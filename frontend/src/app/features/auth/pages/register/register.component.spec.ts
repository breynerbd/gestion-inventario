import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { of, throwError } from 'rxjs';
import { LoginResponse } from '../../models/login-response';

import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {

    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['register', 'saveSession']
    );

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe registrar al usuario y solicitar el cambio de contraseña', () => {
    const response: LoginResponse = {
      accessToken: 'token-prueba',
      refreshToken: 'refresh-prueba',
      tokenType: 'Bearer',
      userId: 2,
      username: 'nuevoUsuario',
      roleName: 'ASISTENTE',
      mustChangePassword: true
    };

    authServiceMock.register.and.returnValue(of(response));

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.username = 'nuevoUsuario';
    component.password = 'ClavePrueba123!';
    component.firstNames = 'Ana';
    component.lastNames = 'Lopez';
    component.email = 'ana@example.com';
    component.phone = '12345678';
    component.errorMessage = 'Error anterior';

    component.register();

    expect(authServiceMock.register).toHaveBeenCalledOnceWith({
      username: 'nuevoUsuario',
      password: 'ClavePrueba123!',
      firstNames: 'Ana',
      lastNames: 'Lopez',
      email: 'ana@example.com',
      phone: '12345678'
    });

    expect(authServiceMock.saveSession).toHaveBeenCalledOnceWith(response);
    expect(component.errorMessage).toBe('');
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['/change-password'],
      { replaceUrl: true }
    );
  });

  it('debe mostrar un error cuando el registro sea rechazado', () => {
    authServiceMock.register.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El usuario ya existe' }
      }))
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(console, 'log');

    component.username = 'usuarioExistente';
    component.password = 'ClavePrueba123!';
    component.firstNames = 'Ana';
    component.lastNames = 'Lopez';
    component.email = 'ana@example.com';
    component.phone = '12345678';

    component.register();

    expect(component.errorMessage).toBe('No se pudo completar el registro');
    expect(authServiceMock.saveSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });


});
