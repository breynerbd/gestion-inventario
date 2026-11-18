import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';

import { AuthService } from '../../features/auth/services/auth.service';
import { catchError, switchMap, throwError } from 'rxjs';
import {Router} from '@angular/router';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
    const authService = inject(AuthService);
    const accessToken = authService.getAccessToken();

    const router = inject(Router);

    const endSession = () => {
      authService.logout();
      void router.navigate(['/login'], { replaceUrl: true });
    };

    if(!accessToken) {
        return next(request);
    }

    const authenticatedRequest = request.clone({
        setHeaders: {
            Authorization: `Bearer ${accessToken}`
        }
    });

    return next(authenticatedRequest).pipe(

        catchError((error: HttpErrorResponse) => {
            if (error.status === 403
              && error.error?.code === 'PASSWORD_CHANGE_REQUIRED') {

              localStorage.setItem('mustChangePassword', 'true');

              void router.navigate(['/change-password'], {
                replaceUrl: true
              });

              return throwError(() => error);
            }

            if(error.status !== 401 || request.url.includes("/refresh")
              || request.url.includes('/login')
              || request.url.includes('/register')) {
                return throwError(() => error);
            }

            const refreshToken = localStorage.getItem("refreshToken");

            if(!refreshToken) {
                endSession()
                return throwError(() => error);
            }

            return authService.refreshToken(refreshToken).pipe(

                catchError((refreshError) => {
                  if (authService.getAccessToken() === accessToken) {
                    endSession();
                  }
                  return throwError(() => refreshError);
                }),
                switchMap((response) => {

                  const currentToken = authService.getAccessToken();

                  if (currentToken !== accessToken
                    && currentToken !== response.accessToken) {
                    return throwError(() => error);
                  }

                  authService.saveSession(response);

                    const newRequest = request.clone({
                        setHeaders: {
                            Authorization: `Bearer ${response.accessToken}`
                        }
                    });

                    return next(newRequest);
                })
            );
        })
    );
};
