/// <reference types="jasmine" />

import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';


import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
      TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['isAuthenticated', 'mustChangePassword']
    );

    authServiceMock.isAuthenticated.and.returnValue(true);
    authServiceMock.mustChangePassword.and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock }
      ]
    });
  });

  it('debe redirigir al login cuando no exista una sesion', () => {
    authServiceMock.isAuthenticated.and.returnValue(false);

    const route = {
      routeConfig: { path: 'dashboard' }
    } as ActivatedRouteSnapshot;

    const state = { url: '/dashboard' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const router = TestBed.inject(Router);

    expect(result).toEqual(router.createUrlTree(['/login']));
    expect(authServiceMock.mustChangePassword).not.toHaveBeenCalled();
  });

  it('debe exigir el cambio de contraseña antes de entrar al dashboard', () => {
    authServiceMock.mustChangePassword.and.returnValue(true);

    const route = { routeConfig: { path: 'dashboard' } } as ActivatedRouteSnapshot;

    const state = { url: '/dashboard' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const router = TestBed.inject(Router);

    expect(result).toEqual(
      router.createUrlTree(['/change-password'])
    );
  });

  it('debe permitir abrir cambio de contraseña cuando sea obligatorio', () => {
    authServiceMock.mustChangePassword.and.returnValue(true);

    const route = { routeConfig: { path: 'change-password' } } as ActivatedRouteSnapshot;

    const state = { url: '/change-password' } as RouterStateSnapshot;

    expect(executeGuard(route, state)).toBeTrue();
  });

  it('debe permitir el acceso con sesion y sin cambio obligatorio', () => {
    const route = {
      routeConfig: { path: 'dashboard' }
    } as ActivatedRouteSnapshot;

    const state = {
      url: '/dashboard'
    } as RouterStateSnapshot;

    expect(executeGuard(route, state)).toBeTrue();
  });

});
