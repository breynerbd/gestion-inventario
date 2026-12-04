import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, finalize, shareReplay } from 'rxjs';
import { LoginRequest } from '../models/login-request';
import { LoginResponse } from '../models/login-response';
import { RegisterRequest } from '../models/register-request';
import { RefreshTokenRequest } from '../models/refresh-token-request';
import { ChangePasswordRequest } from '../models/change-password-request';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = "/api/auth"
  private readonly operations = signal<string[]>([]);
  private refreshRequest: Observable<LoginResponse> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly http: HttpClient, private readonly router: Router) {

  }

  login(request: LoginRequest): Observable<LoginResponse>{
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      request
    );
  }

  register(request: RegisterRequest): Observable<LoginResponse>{
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/register`,
      request
    );
  }

  refreshToken(refreshToken: string): Observable<LoginResponse>{
    if(this.refreshRequest){
      return this.refreshRequest;
    }

    const request: RefreshTokenRequest = {
      refreshToken: refreshToken
    };

    this.refreshRequest = this.http.post<LoginResponse>(
      `${this.apiUrl}/refresh`,
      request
    ).pipe(
      finalize(() => {
        this.refreshRequest = null;
      }),
      shareReplay({
        bufferSize: 1,
        refCount: true
      })
    );

    return this.refreshRequest;
  }

  saveSession(response: LoginResponse): void{
    localStorage.setItem("accessToken", response.accessToken)
    localStorage.setItem("refreshToken", response.refreshToken)
    localStorage.setItem("username", response.username)
    localStorage.setItem("roleName", response.roleName)
    localStorage.setItem("mustChangePassword", String(response.mustChangePassword));
    this.startAutoRefresh();
  }

  getAccessToken = (): string | null => localStorage.getItem('accessToken');
  getUsername = (): string | null => localStorage.getItem('username');
  getRoleName = (): string | null => localStorage.getItem('roleName');

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  loadOperations() : Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/operations`).pipe(
      tap({
        next: operations => this.operations.set(operations),
        error: () => this.operations.set([])
      })
    );
  }

  hasOperation(operation: string): boolean {
    return this.operations().includes(operation);
  }

  logout(): void {
    this.stopAutoRefresh();
    this.operations.set([]);
    ['accessToken', 'refreshToken', 'username', 'roleName', 'mustChangePassword'].forEach(key => {
      localStorage.removeItem(key);
    });
  }

  mustChangePassword(): boolean {
    return localStorage.getItem("mustChangePassword") === "true";
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/change-password`,
      request
    );
  }

  private getRefreshDelay(token: string): number | null {
    try {
      const payload = token.split('.')[1];

      if (!payload) {
        return null;
      }

      const base64 = payload.replaceAll('-', '+').replaceAll('_', '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');

      const claims = JSON.parse(atob(padded));

      if (!Number.isFinite(claims.exp) || !Number.isFinite(claims.iat) || claims.exp <= claims.iat) {
        return null;
      }

      const lifetime = (claims.exp - claims.iat) * 1000;
      const margin = Math.min(60_000, lifetime * 0.2);

      return Math.max(
        0, claims.exp * 1000 - Date.now() - margin
      );
    } catch {
      return null;
    }
  }
  startAutoRefresh(): void {
    this.stopAutoRefresh();

    const token = this.getAccessToken();

    if (!token) {
      return;
    }

    const delay = this.getRefreshDelay(token);

    if (delay === null) {
      this.logout();
      void this.router.navigate(['/login'], { replaceUrl: true });
      return;
    }

    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;

      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        this.logout();
        void this.router.navigate(['/login'], { replaceUrl: true });
        return;
      }

      this.refreshToken(refreshToken).subscribe({
        next: response => {
          if (this.getAccessToken() !== token) {
            return;
          }

          this.saveSession(response);
        },
        error: () => {
          if (this.getAccessToken() !== token) {
            return;
          }

          this.logout();
          void this.router.navigate(['/login'], {
            replaceUrl: true
          });
        }
      });
    }, delay);
  }

  stopAutoRefresh(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
}
