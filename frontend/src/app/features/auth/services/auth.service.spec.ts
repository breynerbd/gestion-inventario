import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, HttpErrorResponse } from '@angular/common/http';
import { LoginResponse } from '../models/login-response';
import { CanActivateFn, provideRouter } from '@angular/router';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe enviar las credenciales por POST y devolver la respuesta', () => {
    const credentials = {
      username: 'usuario',
      password: 'ClavePrueba123!'
    };

    const response: LoginResponse = {
      accessToken: 'token-prueba',
      refreshToken: 'refresh-prueba',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: false
    };

    let received: LoginResponse | undefined;

    service.login(credentials).subscribe(result => {
      received = result;
    });

    const request = httpTesting.expectOne('/api/auth/login');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);

    request.flush(response);

    expect(received).toEqual(response);
  });

  it('debe propagar el error cuando las credenciales sean incorrectas', () => {
    let receivedError: HttpErrorResponse | undefined;

    service.login({
      username: 'usuario',
      password: 'IncorrectPass'
    }).subscribe({
      next: () => fail('No debe devolver una respuesta exitosa'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    const request = httpTesting.expectOne('/api/auth/login');

    request.flush(
      { error: 'Credenciales incorrectas' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(receivedError?.status).toBe(401);
    expect(receivedError?.error).toEqual({
      error: 'Credenciales incorrectas'
    });
  });

  it('debe compartir una sola solicitud de renovacion entre dos llamadas', () => {
    const response: LoginResponse = {
      accessToken: 'token-renovado',
      refreshToken: 'refresh-renovado',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: false
    };

    let firstResult: LoginResponse | undefined;
    let secondResult: LoginResponse | undefined;

    service.refreshToken('refresh-actual').subscribe(result => {
      firstResult = result;
    });

    service.refreshToken('refresh-actual').subscribe(result => {
      secondResult = result;
    });

    const request = httpTesting.expectOne('/api/auth/refresh');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      refreshToken: 'refresh-actual'
    });

    request.flush(response);

    expect(firstResult).toEqual(response);
    expect(secondResult).toEqual(response);
  });

  it('debe permitir otra renovacion despues de un error', () => {
    let firstError: HttpErrorResponse | undefined;

    service.refreshToken('refresh-invalido').subscribe({
      next: () => fail('La primera renovacion debe fallar'),
      error: (error: HttpErrorResponse) => {
        firstError = error;
      }
    });

    const firstRequest = httpTesting.expectOne('/api/auth/refresh');

    firstRequest.flush(
      { error: 'Token invalido' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(firstError?.status).toBe(401);

    const response: LoginResponse = {
      accessToken: 'token-nuevo',
      refreshToken: 'refresh-nuevo',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: false
    };

    let received: LoginResponse | undefined;

    service.refreshToken('otro-refresh').subscribe(result => {
      received = result;
    });

    const secondRequest = httpTesting.expectOne('/api/auth/refresh');

    expect(secondRequest.request.body).toEqual({
      refreshToken: 'otro-refresh'
    });

    secondRequest.flush(response);

    expect(received).toEqual(response);
  });

  it('debe habilitar solo las operaciones recibidas del backend', () => {
    expect(service.hasOperation('LISTAR_USUARIOS')).toBeFalse();

    let received: string[] | undefined;

    service.loadOperations().subscribe(operations => {
      received = operations;
    });

    const request = httpTesting.expectOne('/api/auth/operations');

    expect(request.request.method).toBe('GET');

    request.flush([
      'LISTAR_USUARIOS',
      'CREAR_USUARIO'
    ]);

    expect(received).toEqual([
      'LISTAR_USUARIOS',
      'CREAR_USUARIO'
    ]);
    expect(service.hasOperation('LISTAR_USUARIOS')).toBeTrue();
    expect(service.hasOperation('CREAR_USUARIO')).toBeTrue();
    expect(service.hasOperation('INACTIVAR_USUARIO')).toBeFalse();
  });

  it('debe limpiar las operaciones si falla su recarga', () => {
    service.loadOperations().subscribe();

    httpTesting.expectOne('/api/auth/operations').flush(['CREAR_USUARIO']);

    expect(service.hasOperation('CREAR_USUARIO')).toBeTrue();

    let receivedError: HttpErrorResponse | undefined;

    service.loadOperations().subscribe({
      next: () => fail('La recarga debe fallar'),
      error: (error: HttpErrorResponse) => {
        receivedError = error;
      }
    });

    httpTesting.expectOne('/api/auth/operations').flush(
      { error: 'No autorizado' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(receivedError?.status).toBe(401);
    expect(service.hasOperation('CREAR_USUARIO')).toBeFalse();
  });

});
