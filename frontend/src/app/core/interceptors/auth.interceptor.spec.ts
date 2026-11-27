import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';
import { authInterceptor } from './auth.interceptor';
import { of, throwError } from 'rxjs';
import { LoginResponse } from '../../features/auth/models/login-response';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getAccessToken', 'refreshToken', 'saveSession', 'logout']
    );

    authServiceMock.getAccessToken.and.returnValue(null);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('debe enviar la solicitud sin Authorization cuando no exista token', () => {
    let received: unknown;

    http.get('/api/products').subscribe(response => {
      received = response;
    });

    const request = httpTesting.expectOne('/api/products');

    expect(request.request.method).toBe('GET');
    expect(request.request.headers.has('Authorization')).toBeFalse();

    request.flush([]);

    expect(received).toEqual([]);
    expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('debe agregar el token al encabezado Authorization', () => {
    authServiceMock.getAccessToken.and.returnValue('token-prueba');

    let received: unknown;

    http.get('/api/products').subscribe(response => {
      received = response;
    });

    const request = httpTesting.expectOne('/api/products');

    expect(request.request.headers.get('Authorization')).toBe('Bearer token-prueba');

    request.flush([]);

    expect(received).toEqual([]);
    expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('debe cerrar sesion ante un 401 sin token de renovacion', () => {
    authServiceMock.getAccessToken.and.returnValue('token-vencido');
    spyOn(Storage.prototype, 'getItem').and.returnValue(null);

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/products').subscribe({
      next: () => fail('La solicitud debe fallar'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    const request = httpTesting.expectOne('/api/products');

    request.flush( { error: 'Token vencido' }, { status: 401, statusText: 'Unauthorized' } );

    expect(receivedError?.status).toBe(401);
    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['/login'],
      { replaceUrl: true }
    );
  });

  it('debe renovar el token y reintentar la solicitud ante un 401', () => {
    authServiceMock.getAccessToken.and.returnValue('token-anterior');
    spyOn(Storage.prototype, 'getItem').and.returnValue('refresh-actual');

    const session: LoginResponse = {
      accessToken: 'token-nuevo',
      refreshToken: 'refresh-nuevo',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: false
    };

    authServiceMock.refreshToken.and.returnValue(of(session));

    let received: unknown;

    http.get('/api/products').subscribe(response => {
      received = response;
    });

    const firstRequest = httpTesting.expectOne('/api/products');

    expect(firstRequest.request.headers.get('Authorization')).toBe('Bearer token-anterior');

    firstRequest.flush( { error: 'Token vencido' }, { status: 401, statusText: 'Unauthorized' } );

    expect(authServiceMock.refreshToken).toHaveBeenCalledOnceWith('refresh-actual');
    expect(authServiceMock.saveSession).toHaveBeenCalledOnceWith(session);

    const retry = httpTesting.expectOne('/api/products');

    expect(retry.request.headers.get('Authorization')).toBe('Bearer token-nuevo');

    retry.flush([]);

    expect(received).toEqual([]);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('debe cerrar sesion si falla la renovacion del token', () => {
    authServiceMock.getAccessToken.and.returnValue('token-anterior');
    spyOn(Storage.prototype, 'getItem').and.returnValue('refresh-invalido');

    const refreshError = new HttpErrorResponse({
      status: 401,
      statusText: 'Unauthorized',
      error: { error: 'Token de renovacion invalido' }
    });

    authServiceMock.refreshToken.and.returnValue(
      throwError(() => refreshError)
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/products').subscribe({
      next: () => fail('La solicitud debe fallar'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    httpTesting.expectOne('/api/products').flush({ error: 'Token vencido' }, { status: 401, statusText: 'Unauthorized' } );

    expect(receivedError).toBe(refreshError);
    expect(authServiceMock.refreshToken).toHaveBeenCalledOnceWith('refresh-invalido');
    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledOnceWith(['/login'], { replaceUrl: true });

    httpTesting.expectNone('/api/products');
  });

  it('debe conservar la sesion y propagar un 403 por falta de permisos', () => {
    authServiceMock.getAccessToken.and.returnValue('token-valido');

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/users').subscribe({
      next: () => fail('La solicitud debe fallar'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    httpTesting.expectOne('/api/users').flush({ error: 'No tienes permiso' },{ status: 403, statusText: 'Forbidden' });

    expect(receivedError?.status).toBe(403);
    expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('debe redirigir al cambio obligatorio de contraseña', () => {
    authServiceMock.getAccessToken.and.returnValue('token-valido');

    const storageSpy = spyOn(Storage.prototype, 'setItem');
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/products').subscribe({
      next: () => fail('La solicitud debe fallar'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    httpTesting.expectOne('/api/products').flush( { code: 'PASSWORD_CHANGE_REQUIRED' },{ status: 403, statusText: 'Forbidden' } );

    expect(receivedError?.status).toBe(403);
    expect(storageSpy).toHaveBeenCalledOnceWith('mustChangePassword', 'true');
    expect(navigateSpy).toHaveBeenCalledOnceWith(['/change-password'],{ replaceUrl: true });
    expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh'
  ].forEach(url => {
    it(`no debe renovar el token ante un 401 en ${url}`, () => {
      authServiceMock.getAccessToken.and.returnValue('token-anterior');
      spyOn(Storage.prototype, 'getItem').and.returnValue('refresh-actual');

      const router = TestBed.inject(Router);
      const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

      let receivedError: HttpErrorResponse | undefined;

      http.post(url, {}).subscribe({
        next: () => fail('La solicitud debe fallar'),
        error: (error: HttpErrorResponse) => {
          receivedError = error;
        }
      });

      httpTesting.expectOne(url).flush({ error: 'No autorizado' }, { status: 401, statusText: 'Unauthorized' });

      expect(receivedError?.status).toBe(401);
      expect(authServiceMock.refreshToken).not.toHaveBeenCalled();
      expect(authServiceMock.logout).not.toHaveBeenCalled();
      expect(navigateSpy).not.toHaveBeenCalled();
    });
  });

});
