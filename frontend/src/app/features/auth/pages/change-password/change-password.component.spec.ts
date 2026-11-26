import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChangePasswordComponent } from './change-password.component';
import { of, throwError } from 'rxjs';

describe('ChangePasswordComponent', () => {
  let component: ChangePasswordComponent;
  let fixture: ComponentFixture<ChangePasswordComponent>;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['changePassword', 'logout']
    );

    await TestBed.configureTestingModule({
      imports: [ChangePasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('no debe enviar el formulario cuando los campos esten vacios', () => {
    component.submit();

    expect(component.form.invalid).toBeTrue();
    expect(component.form.controls.currentPassword.touched).toBeTrue();
    expect(component.form.controls.newPassword.touched).toBeTrue();
    expect(component.form.controls.confirmPassword.touched).toBeTrue();
    expect(authServiceMock.changePassword).not.toHaveBeenCalled();
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(component.saving).toBeFalse();
  });

  it('no debe guardar cuando las contraseñas no coincidan', () => {
    component.form.setValue({
      currentPassword: 'Actual123!',
      newPassword: 'NuevaClave123!',
      confirmPassword: 'OtraClave123!'
    });

    component.submit();

    expect(component.form.controls.newPassword.valid).toBeTrue();
    expect(component.form.controls.confirmPassword.valid).toBeTrue();
    expect(component.form.hasError('passwordMismatch')).toBeTrue();
    expect(authServiceMock.changePassword).not.toHaveBeenCalled();
    expect(component.saving).toBeFalse();
  });

  it('debe cambiar la contraseña y volver al login', () => {
    const request = {
      currentPassword: 'Actual123!',
      newPassword: 'NuevaClave123!',
      confirmPassword: 'NuevaClave123!'
    };

    authServiceMock.changePassword.and.returnValue(of(void 0));

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.form.setValue(request);
    component.errorMessage = 'Error anterior';

    component.submit();

    expect(authServiceMock.changePassword).toHaveBeenCalledOnceWith(request);
    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(component.errorMessage).toBe('');
    expect(component.form.getRawValue()).toEqual({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['/login'],
      {
        queryParams: { passwordChanged: 'true' },
        replaceUrl: true
      }
    );
  });

  it('debe mostrar el error y permitir reintentar sin cerrar sesion', () => {
    const request = {
      currentPassword: 'Actual123!',
      newPassword: 'NuevaClave123!',
      confirmPassword: 'NuevaClave123!'
    };

    authServiceMock.changePassword.and.returnValue(
      throwError(() => ({
        status: 400,
        error: { error: 'La contraseña actual es incorrecta' }
      }))
    );

    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.form.setValue(request);

    component.submit();

    expect(authServiceMock.changePassword).toHaveBeenCalledOnceWith(request);
    expect(component.errorMessage).toBe('La contraseña actual es incorrecta');
    expect(component.saving).toBeFalse();
    expect(component.form.getRawValue()).toEqual(request);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('no debe guardar una contraseña sin mayuscula numero ni simbolo', () => {
    component.form.setValue({
      currentPassword: 'Actual123!',
      newPassword: 'qwertyuiop',
      confirmPassword: 'qwertyuiop'
    });

    component.submit();

    expect(component.form.hasError('passwordMismatch')).toBeFalse();
    expect(component.form.controls.newPassword.hasError('pattern')).toBeTrue();
    expect(authServiceMock.changePassword).not.toHaveBeenCalled();
    expect(component.saving).toBeFalse();
  });

});
