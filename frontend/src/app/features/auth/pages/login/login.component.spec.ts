import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../services/auth.service';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginResponse } from '../../models/login-response';

import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['login', 'saveSession']
    );
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe abrir cambio de contraseña cuando sea obligatorio', () => {
    const response: LoginResponse = {
      accessToken: 'token-prueba',
      refreshToken: 'refresh-prueba',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: true
    };

    authServiceMock.login.and.returnValue(of(response));

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.username = 'usuario';
    component.password = 'ClavePrueba123!';

    component.login();

    expect(authServiceMock.saveSession).toHaveBeenCalledOnceWith(response);
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['/change-password'],
      { replaceUrl: true }
    );
  });

  it('debe guardar la sesion y abrir el dashboard al iniciar sesion', () => {
    const response: LoginResponse = {
      accessToken: 'token-prueba',
      refreshToken: 'refresh-prueba',
      tokenType: 'Bearer',
      userId: 1,
      username: 'usuario',
      roleName: 'ASISTENTE',
      mustChangePassword: false
    };

    authServiceMock.login.and.returnValue(of(response));

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.username = 'usuario';
    component.password = 'ClavePrueba123!';
    component.errorMessage = 'Error anterior';

    component.login();

    expect(authServiceMock.login).toHaveBeenCalledOnceWith({
      username: 'usuario',
      password: 'ClavePrueba123!'
    });
    expect(authServiceMock.saveSession).toHaveBeenCalledOnceWith(response);
    expect(component.errorMessage).toBe('');
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['/dashboard'],
      { replaceUrl: true }
    );
  });

  it('debe mostrar un error sin guardar sesion ni navegar', () => {
    authServiceMock.login.and.returnValue(
      throwError(() => ({
        status: 401,
        error: { error: 'Credenciales incorrectas' }
      }))
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(console, 'error');

    component.username = 'usuario';
    component.password = 'ClaveIncorrecta';

    component.login();

    expect(component.errorMessage)
      .toBe('Usuario o contraseña incorrectos.');
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('debe mostrar el mensaje de cuenta bloqueada sin iniciar sesion', () => {
    authServiceMock.login.and.returnValue(
      throwError(() => ({
        status: 403,
        error: { error: 'El usuario está bloqueado' }
      }))
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(console, 'error');

    component.username = 'usuario';
    component.password = 'ClavePrueba123!';

    component.login();

    expect(component.errorMessage).toBe('Tu cuenta está bloqueada.');
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('debe mostrar el mensaje de cuenta inactiva sin iniciar sesion', () => {
    authServiceMock.login.and.returnValue(
      throwError(() => ({
        status: 403,
        error: { error: 'El usuario está inactivo' }
      }))
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(console, 'error');

    component.username = 'usuario';
    component.password = 'ClavePrueba123!';

    component.login();

    expect(component.errorMessage).toBe('Tu cuenta está inactiva.');
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
