/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserService } from '../../services/user.service';
import { RoleService } from '../../../roles/services/role.service';
import { AuthService } from '../../../auth/services/auth.service';
import { of, throwError } from 'rxjs';

import { UsersComponent } from './users.component';
import {UserResponse} from '../../models/user-response';

describe('UsersComponent', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;
  let userServiceMock: jasmine.SpyObj<UserService>;
  let roleServiceMock: jasmine.SpyObj<RoleService>;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    userServiceMock = jasmine.createSpyObj<UserService>('UserService', ['getUsersPage', 'createUser', 'updateUser', 'changeStatus']);

    roleServiceMock = jasmine.createSpyObj<RoleService>('RoleService',['getRoles']);

    authServiceMock = jasmine.createSpyObj<AuthService>('AuthService',['hasOperation']);

    userServiceMock.getUsersPage.and.returnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: true
    }));

    roleServiceMock.getRoles.and.returnValue(of([]));
    authServiceMock.hasOperation.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        { provide: UserService, useValue: userServiceMock },
        { provide: RoleService, useValue: roleServiceMock },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la primera pagina sin consultar roles cuando no tenga permisos de gestion', () => {

    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(0, 10,  'userId,asc', '');

    expect(roleServiceMock.getRoles).not.toHaveBeenCalled();
    expect(component.users).toEqual([]);
    expect(component.totalPages).toBe(0);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No hay usuarios registrados.');
    expect(element.querySelector('.new-user-button')).toBeNull();
  });

  it('debe alternar el orden de usuario y volver a la primera pagina', () => {

    userServiceMock.getUsersPage.calls.reset();
    component.currentPage = 3;

    component.sortBy('username');

    expect(component.currentPage).toBe(1);
    expect(component.sortColumn).toBe('username');
    expect(component.sortDirection).toBe('asc');
    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith( 0, 10, 'username,asc', '' );

    component.sortBy('username');

    expect(component.sortDirection).toBe('desc');
    expect(userServiceMock.getUsersPage).toHaveBeenCalledTimes(2);
    expect(userServiceMock.getUsersPage.calls.mostRecent().args).toEqual([ 0, 10, 'username,desc', '']);
  });

  it('debe buscar desde la primera pagina conservando el orden elegido', () => {

    userServiceMock.getUsersPage.calls.reset();

    component.currentPage = 3;
    component.sortColumn = 'username';
    component.sortDirection = 'desc';

    component.onSearchChange('Herlin');

    expect(component.searchTerm).toBe('Herlin');
    expect(component.currentPage).toBe(1);
    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(0,10,'username,desc','Herlin');
  });

  it('debe cambiar de pagina conservando la busqueda y el orden', () => {
    userServiceMock.getUsersPage.calls.reset();

    component.totalPages = 3;
    component.searchTerm = 'Herlin';
    component.sortColumn = 'username';
    component.sortDirection = 'desc';

    component.changePage(2);

    expect(component.currentPage).toBe(2);
    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(1, 10, 'username,desc', 'Herlin');
  });

  it('debe mostrar en la tabla los usuarios recibidos', () => {

    const user: UserResponse = {
      userId: 1,
      username: 'Herlin',
      password: '',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'herlin@gmail.com',
      phone: '12345678',
      roleId: 2,
      roleName: 'ASISTENTE',
      status: 'ACTIVO',
      failedAttempts: 0,
      creationDate: '2026-11-27T08:00:00',
      modificationDate: '2026-11-27T08:00:00'
    };

    userServiceMock.getUsersPage.and.returnValue(of({
      content: [user],
      totalElements: 1,
      totalPages: 1,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: false
    }));

    component.loadUsers();
    fixture.detectChanges();

    expect(component.users).toEqual([user]);
    expect(component.totalPages).toBe(1);

    const element: HTMLElement = fixture.nativeElement;
    const rows = element.querySelectorAll('tbody tr');

    expect(rows.length).toHaveSize(1);
    expect(rows[0].textContent).toContain('Herlin');
    expect(rows[0].textContent).toContain('herlin@gmail.com');
    expect(rows[0].textContent).toContain('ASISTENTE');
    expect(element.querySelector('.empty-users')).toBeNull();
  });

  it('debe mostrar un mensaje si falla la carga de usuarios', () => {

    userServiceMock.getUsersPage.calls.reset();

    userServiceMock.getUsersPage.and.returnValue(
      throwError(() => ({
        status: 500,
        error: { error: 'Error del servidor' }
      }))
    );

    spyOn(console, 'error');

    component.loadUsers();
    fixture.detectChanges();

    expect(userServiceMock.getUsersPage).toHaveBeenCalledTimes(1);
    expect(component.errorMessage).toBe('No se pudieron cargar los usuarios');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se pudieron cargar los usuarios');

  });

  it('debe mostrar Nuevo Usuario y cargar roles cuando tenga permiso de crear', () => {
    authServiceMock.hasOperation.and.callFake(
      operation => operation === 'CREAR_USUARIO'
    );

    component.loadRoles();
    fixture.detectChanges();

    expect(roleServiceMock.getRoles).toHaveBeenCalledTimes(1);

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>(
      '.new-user-button'
    );

    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('Nuevo Usuario');
  });

  it('no debe crear ni actualizar usuarios con campos obligatorios vacios', () => {

    component.newUser = {
      username: '',
      password: '',
      firstNames: '',
      lastNames: '',
      email: '',
      phone: '',
      roleId: 0
    };

    component.saveUser();

    expect(component.errorMessageForm).toBe('Completa todos los campos obligatorios.');
    expect(userServiceMock.createUser).not.toHaveBeenCalled();
    expect(userServiceMock.updateUser).not.toHaveBeenCalled();

  });

  it('no debe guardar un usuario con correo invalido', () => {
    component.newUser = {
      username: 'Herlin',
      password: 'Qwertyuiop123!',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'correo-invalido',
      phone: '12345678',
      roleId: 2
    };

    component.saveUser();

    expect(component.errorMessageForm).toBe('Ingresa un correo electrónico válido.');
    expect(userServiceMock.createUser).not.toHaveBeenCalled();
    expect(userServiceMock.updateUser).not.toHaveBeenCalled();
  });

  it('debe crear el usuario cerrar el formulario y recargar el listado', () => {
    const data = {
      username: 'Herlin',
      password: 'Qwertyuiop123!',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'herlin@gmail.com',
      phone: '12345678',
      roleId: 2
    };

    userServiceMock.createUser.and.returnValue(of({
      ...data,
      userId: 1,
      roleName: 'ASISTENTE',
      status: 'ACTIVO',
      failedAttempts: 0,
      creationDate: '2026-11-27T08:00:00',
      modificationDate: '2026-11-27T08:00:00'
    }));

    userServiceMock.getUsersPage.calls.reset();
    component.newUser = { ...data };
    component.showForm = true;
    component.editingUserId = null;

    component.saveUser();

    expect(userServiceMock.createUser).toHaveBeenCalledOnceWith(data);
    expect(userServiceMock.updateUser).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newUser.username).toBe('');
    expect(component.newUser.password).toBe('');
    expect(component.newUser.roleId).toBe(0);
    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(0, 10, 'userId,asc', '');

  });

  it('debe conservar el formulario y sus datos si falla la creacion', () => {
    const data = {
      username: 'Herlin',
      password: 'ClavePrueba123!',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'herlin@gmail.com',
      phone: '12345678',
      roleId: 2
    };

    userServiceMock.createUser.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El correo ya existe' }
      }))
    );

    spyOn(console, 'error');
    userServiceMock.getUsersPage.calls.reset();

    component.newUser = { ...data };
    component.showForm = true;

    component.saveUser();

    expect(userServiceMock.createUser).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('El correo ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newUser).toEqual(data);
    expect(userServiceMock.updateUser).not.toHaveBeenCalled();
    expect(userServiceMock.getUsersPage).not.toHaveBeenCalled();
  });

  it('debe actualizar al usuario sin crear otro ni enviar su contraseña', () => {
    const data = {
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'newherlin@gmail.com',
      phone: '87654321',
      roleId: 2
    };

    userServiceMock.updateUser.and.returnValue(of({
      ...data,
      userId: 1,
      username: 'Herlin',
      password: '',
      roleName: 'ASISTENTE',
      status: 'ACTIVO',
      failedAttempts: 0,
      creationDate: '2026-11-27T08:00:00',
      modificationDate: '2026-11-27T09:00:00'
    }));

    userServiceMock.getUsersPage.calls.reset();

    component.editingUserId = 1;
    component.showForm = true;
    component.newUser = {
      ...data,
      username: 'Herlin',
      password: ''
    };

    component.saveUser();

    expect(userServiceMock.updateUser).toHaveBeenCalledOnceWith(1, data);
    expect(userServiceMock.createUser).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingUserId).toBeNull();
    expect(component.newUser.email).toBe('');
    expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(0, 10, 'userId,asc', '');
  });

  it('debe conservar la edicion si el backend rechaza la actualizacion', () => {
    const data = {
      username: 'Herlin',
      password: '',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'herlin@gmail.com',
      phone: '12345678',
      roleId: 2
    };

    userServiceMock.updateUser.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El correo ya existe' }
      }))
    );

    spyOn(console, 'error');
    userServiceMock.getUsersPage.calls.reset();

    component.editingUserId = 1;
    component.showForm = true;
    component.newUser = { ...data };

    component.saveUser();

    expect(userServiceMock.updateUser).toHaveBeenCalledOnceWith(1, {
      firstNames: data.firstNames,
      lastNames: data.lastNames,
      email: data.email,
      phone: data.phone,
      roleId: data.roleId
    });
    expect(component.errorMessageForm).toBe('El correo ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.editingUserId).toBe(1);
    expect(component.newUser).toEqual(data);
    expect(userServiceMock.createUser).not.toHaveBeenCalled();
    expect(userServiceMock.getUsersPage).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', expected: 'INACTIVO' },
    { current: 'INACTIVO', expected: 'ACTIVO' }
  ].forEach(({ current, expected }) => {
    it(`debe cambiar el estado de ${current} a ${expected}`, () => {
      const user: UserResponse = {
        userId: 1,
        username: 'Herlin',
        password: '',
        firstNames: 'Herlin',
        lastNames: 'Gomez',
        email: 'herlin@gomez.com',
        phone: '12345678',
        roleId: 2,
        roleName: 'ASISTENTE',
        status: current,
        failedAttempts: 0,
        creationDate: '2026-11-27T08:00:00',
        modificationDate: '2026-11-27T08:00:00'
      };

      userServiceMock.changeStatus.and.returnValue(of({ ...user, status: expected }));
      userServiceMock.getUsersPage.calls.reset();

      component.changeStatus(user);

      expect(userServiceMock.changeStatus).toHaveBeenCalledOnceWith(1, { status: expected });
      expect(userServiceMock.getUsersPage).toHaveBeenCalledOnceWith(0, 10, 'userId,asc', '');
    });
  });


});
