/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { RolesComponent } from './roles.component';
import { RoleService } from '../../services/role.service';
import { RoleResponse } from '../../models/role-response';
import { AuthService } from '../../../auth/services/auth.service';
import { PageResponse } from '../../../../shared/models/page-response';

describe('RolesComponent', () => {
  let component: RolesComponent;
  let fixture: ComponentFixture<RolesComponent>;
  let roleService: jasmine.SpyObj<RoleService>;
  let authService: jasmine.SpyObj<AuthService>;

  function makeRole(changes: Partial<RoleResponse> = {}): RoleResponse {
    return {
      roleId: 1,
      roleName: 'OPERADOR',
      description: 'Gestiona el inventario',
      status: 'ACTIVO',
      creationDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T09:00:00',
      ...changes
    };
  }

  function makePage(content: RoleResponse[] = [],totalPages = content.length ? 1 : 0): PageResponse<RoleResponse> {
    return {
      content,
      totalElements: content.length,
      totalPages,
      size: 10,
      number: 0,
      first: true,
      last: totalPages <= 1,
      empty: content.length === 0
    };
  }

  beforeEach(async () => {
    roleService = jasmine.createSpyObj<RoleService>(
      'RoleService',
      ['getRolesPage', 'createRole', 'updateRole', 'changeStatus']
    );

    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['hasOperation']
    );

    roleService.getRolesPage.and.returnValue(of(makePage()));
    roleService.createRole.and.returnValue(of(makeRole()));
    roleService.updateRole.and.returnValue(of(makeRole()));
    roleService.changeStatus.and.returnValue(of(makeRole()));
    authService.hasOperation.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [RolesComponent],
      providers: [
        { provide: RoleService, useValue: roleService },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la primera página y mostrar el listado vacío', () => {
    expect(roleService.getRolesPage).toHaveBeenCalledWith(0, 10, 'roleId,asc');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.empty-roles')?.textContent).toContain('No hay roles registrados.');

    expect(element.querySelector('.roles-header button')).toBeNull();
  });

  it('debe mostrar los datos del rol en la tabla', () => {
    roleService.getRolesPage.and.returnValue(of(makePage([makeRole()])));

    component.loadRoles();
    fixture.detectChanges();

    const row: HTMLTableRowElement =
      fixture.nativeElement.querySelector('tbody tr');

    expect(row.textContent).toContain('OPERADOR');
    expect(row.textContent).toContain('Gestiona el inventario');
    expect(row.textContent).toContain('ACTIVO');
    expect(fixture.nativeElement.querySelector('.empty-roles')).toBeNull();
  });

  it('debe alternar el orden y regresar a la primera página', () => {
    component.currentPage = 3;

    component.sortBy('roleName');

    expect(component.currentPage).toBe(1);
    expect(roleService.getRolesPage).toHaveBeenCalledWith(0, 10, 'roleName,asc');

    component.sortBy('roleName');

    expect(roleService.getRolesPage).toHaveBeenCalledWith(0, 10, 'roleName,desc');

    fixture.detectChanges();

    const header: HTMLElement =
      fixture.nativeElement.querySelectorAll('thead th')[1];

    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(header.textContent).toContain('▼');
  });

  it('debe cambiar de página conservando el orden', () => {
    component.totalPages = 3;
    component.sortColumn = 'roleName';
    component.sortDirection = 'desc';

    component.changePage(2);

    expect(component.currentPage).toBe(2);
    expect(roleService.getRolesPage).toHaveBeenCalledWith(1, 10, 'roleName,desc');
  });

  [0, 4].forEach(page => {
    it(`debe ignorar la página fuera de rango ${page}`, () => {
      component.totalPages = 3;
      roleService.getRolesPage.calls.reset();

      component.changePage(page);

      expect(component.currentPage).toBe(1);
      expect(roleService.getRolesPage).not.toHaveBeenCalled();
    });
  });

  it('debe mostrar un mensaje si falla la carga', () => {
    spyOn(console, 'error');
    roleService.getRolesPage.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.loadRoles();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.error-message').textContent).toContain('No se pudieron cargar los roles');
  });

  it('debe permitir abrir el formulario con el permiso de creación', () => {
    authService.hasOperation.and.callFake(
      operation => operation === 'CREAR_ROL'
    );
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.roles-header button');

    expect(button).not.toBeNull();

    button.click();
    fixture.detectChanges();

    expect(component.showForm).toBeTrue();
    expect(component.editingRoleId).toBeNull();
    expect(fixture.nativeElement.querySelector('.role-form')).not.toBeNull();
  });

  it('debe ocultar las acciones de edición y estado sin permisos', () => {
    component.roles = [makeRole()];
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[title="Editar"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[title="Desactivar"]')).toBeNull();
  });

  it('debe mostrar las acciones autorizadas', () => {
    authService.hasOperation.and.callFake(
      operation => ['EDITAR_ROL', 'INACTIVAR_ROL'].includes(operation)
    );
    component.roles = [makeRole()];
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[title="Editar"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[title="Desactivar"]')).not.toBeNull();

  });

  ['', '   '].forEach(roleName => {
    it(`debe rechazar un nombre vacío: ${JSON.stringify(roleName)}`, () => {
      component.newRole = { roleName, description: '' };

      component.saveRole();

      expect(component.errorMessageForm).toBe('El nombre del rol es obligatorio.');
      expect(roleService.createRole).not.toHaveBeenCalled();
      expect(roleService.updateRole).not.toHaveBeenCalled();
    });
  });

  it('debe crear el rol, cerrar el formulario y recargar el listado', () => {
    const data = {
      roleName: 'OPERADOR',
      description: 'Gestiona el inventario'
    };
    component.openForm();
    component.newRole = { ...data };
    roleService.getRolesPage.calls.reset();

    component.saveRole();

    expect(roleService.createRole).toHaveBeenCalledWith(data);
    expect(roleService.updateRole).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newRole).toEqual({ roleName: '', description: '' });
    expect(roleService.getRolesPage).toHaveBeenCalledTimes(1);
  });

  it('debe conservar el formulario si falla la creación', () => {
    spyOn(console, 'error');
    roleService.createRole.and.returnValue(
      throwError(() => ({
        error: { error: 'El nombre del rol ya existe' }
      }))
    );
    component.openForm();
    component.newRole = {
      roleName: 'OPERADOR',
      description: 'Gestiona el inventario'
    };
    roleService.getRolesPage.calls.reset();

    component.saveRole();

    expect(component.errorMessageForm).toBe('El nombre del rol ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newRole.roleName).toBe('OPERADOR');
    expect(roleService.getRolesPage).not.toHaveBeenCalled();
  });

  it('debe cargar los datos al editar un rol', () => {
    const role = makeRole();

    component.editRole(role);

    expect(component.editingRoleId).toBe(role.roleId);
    expect(component.showForm).toBeTrue();
    expect(component.newRole).toEqual({
      roleName: role.roleName,
      description: role.description
    });
  });

  it('debe actualizar el rol y recargar el listado', () => {
    component.editRole(makeRole());
    component.newRole = {
      roleName: 'SUPERVISOR',
      description: 'Supervisa el inventario'
    };
    roleService.getRolesPage.calls.reset();

    component.saveRole();

    expect(roleService.updateRole).toHaveBeenCalledWith(1, {
      roleName: 'SUPERVISOR',
      description: 'Supervisa el inventario'
    });
    expect(roleService.createRole).not.toHaveBeenCalled();
    expect(component.editingRoleId).toBeNull();
    expect(component.showForm).toBeFalse();
    expect(component.newRole).toEqual({ roleName: '', description: '' });
    expect(roleService.getRolesPage).toHaveBeenCalledTimes(1);
  });

  it('debe conservar los datos si falla la actualización', () => {
    spyOn(console, 'error');
    roleService.updateRole.and.returnValue(
      throwError(() => ({
        error: { error: 'No se pudo guardar el cambio' }
      }))
    );
    component.editRole(makeRole());
    component.newRole.roleName = 'SUPERVISOR';
    roleService.getRolesPage.calls.reset();

    component.saveRole();

    expect(component.errorMessageForm).toBe('No se pudo guardar el cambio');
    expect(component.showForm).toBeTrue();
    expect(component.editingRoleId).toBe(1);
    expect(component.newRole.roleName).toBe('SUPERVISOR');
    expect(roleService.getRolesPage).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', next: 'INACTIVO' },
    { current: 'INACTIVO', next: 'ACTIVO' }
  ].forEach(({ current, next }) => {
    it(`debe cambiar el estado de ${current} a ${next}`, () => {
      roleService.getRolesPage.calls.reset();

      component.changeStatus(makeRole({ status: current }));

      expect(roleService.changeStatus).toHaveBeenCalledWith(1, { status: next });
      expect(roleService.getRolesPage).toHaveBeenCalledTimes(1);
      expect(component.errorMessage).toBe('');
    });
  });

  it('debe mostrar el rechazo del backend por usuarios asociados', () => {
    spyOn(console, 'error');
    const message = 'No se puede inactivar el rol con usuarios asociados';

    roleService.changeStatus.and.returnValue(
      throwError(() => ({ error: { error: message } }))
    );
    roleService.getRolesPage.calls.reset();

    component.changeStatus(makeRole());
    fixture.detectChanges();

    expect(component.errorMessage).toBe(message);
    expect(fixture.nativeElement.querySelector('.error-message').textContent).toContain(message);
    expect(roleService.getRolesPage).not.toHaveBeenCalled();
  });

  it('debe limpiar el formulario al cancelar sin guardar cambios', () => {
    component.editRole(makeRole());
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingRoleId).toBeNull();
    expect(component.newRole).toEqual({ roleName: '', description: '' });
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
    expect(roleService.createRole).not.toHaveBeenCalled();
    expect(roleService.updateRole).not.toHaveBeenCalled();
  });
});
