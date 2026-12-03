/// <reference types="jasmine" />

import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../features/auth/services/auth.service';
import { operationGuard } from './operation.guard';
import {ActivatedRouteSnapshot, CanActivateChildFn, provideRouter, Router, RouterStateSnapshot} from '@angular/router';

import {firstValueFrom, isObservable, of, throwError} from 'rxjs';

describe('operationGuard', () => {
  let authServiceMock: jasmine.SpyObj<AuthService>;

  const executeGuard: CanActivateChildFn = (...parameters) =>
    TestBed.runInInjectionContext(() => operationGuard(...parameters));

  beforeEach(() => {
    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['mustChangePassword', 'loadOperations']
    );

    authServiceMock.mustChangePassword.and.returnValue(false);
    authServiceMock.loadOperations.and.returnValue(of([]));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock }
      ]
    });
  });

  it('debe permitir el acceso cuando tenga la operacion requerida', async () => {
    authServiceMock.loadOperations.and.returnValue(
      of(['LISTAR_USUARIOS'])
    );

    const route = new ActivatedRouteSnapshot();

    route.data = { operation: 'LISTAR_USUARIOS' };

    const state = { url: '/dashboard/users' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const resolved = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(resolved).toBeTrue();
    expect(authServiceMock.loadOperations).toHaveBeenCalledTimes(1);
  });

  it('debe redirigir al dashboard cuando no tenga la operacion requerida', async () => {
    authServiceMock.loadOperations.and.returnValue(
      of(['LISTAR_PRODUCTOS'])
    );

    const route = new ActivatedRouteSnapshot();
    route.data = { operation: 'LISTAR_USUARIOS' };

    const state = { url: '/dashboard/users' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const resolved = isObservable(result) ? await firstValueFrom(result) : await result;

    const router = TestBed.inject(Router);

    expect(resolved).toEqual(
      router.createUrlTree(['/dashboard'])
    );
  });

  it('debe rechazar el acceso si falla la carga de operaciones', async () => {
    authServiceMock.loadOperations.and.returnValue(
      throwError(() => new Error('Error al cargar permisos'))
    );

    const route = new ActivatedRouteSnapshot();
    route.data = { operation: 'LISTAR_USUARIOS' };

    const state = { url: '/dashboard/users' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const resolved = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(resolved).toBeFalse();
    expect(authServiceMock.loadOperations).toHaveBeenCalledTimes(1);
  });

  it('debe exigir cambiar la contraseña sin cargar operaciones', () => {
    authServiceMock.mustChangePassword.and.returnValue(true);

    const route = new ActivatedRouteSnapshot();
    route.data = { operation: 'LISTAR_USUARIOS' };

    const state = { url: '/dashboard/users' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const router = TestBed.inject(Router);

    expect(result).toEqual( router.createUrlTree(['/change-password']) );
    expect(authServiceMock.loadOperations).not.toHaveBeenCalled();
  });

  it('debe permitir una ruta sin operacion requerida', async () => {
    const route = new ActivatedRouteSnapshot();
    route.data = {};

    const state = { url: '/dashboard' } as RouterStateSnapshot;

    const result = executeGuard(route, state);
    const resolved = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(resolved).toBeTrue();
    expect(authServiceMock.loadOperations).toHaveBeenCalledTimes(1);
  });

});
