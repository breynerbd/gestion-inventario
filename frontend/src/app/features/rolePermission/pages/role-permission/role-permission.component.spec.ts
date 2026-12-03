/// <reference types="jasmine" />
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { RolePermissionsComponent } from './role-permission.component';
import { RoleService } from '../../../roles/services/role.service';
import { PermissionService } from '../../../permissions/services/permission.service';
import { RolePermissionService } from '../../services/role-permission.service';
import { RoleResponse } from '../../../roles/models/role-response';
import { PermissionResponse } from '../../../permissions/models/permission-response';
import { RolePermissionResponse } from '../../models/role-permission-response';
import { PageResponse } from '../../../../shared/models/page-response';

describe('RolePermissionsComponent', () => {
  let component: RolePermissionsComponent;
  let fixture: ComponentFixture<RolePermissionsComponent>;
  let roleService: jasmine.SpyObj<RoleService>;
  let permissionService: jasmine.SpyObj<PermissionService>;
  let rolePermissionService: jasmine.SpyObj<RolePermissionService>;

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

  function makePermission(changes: Partial<PermissionResponse> = {}): PermissionResponse {
    return {
      permissionId: 1,
      permissionCode: 'LISTAR_PRODUCTOS',
      permissionName: 'Listar productos',
      module: 'PRODUCTOS',
      description: 'Consulta de productos',
      status: 'ACTIVO',
      creationDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T09:00:00',
      ...changes
    };
  }

  function makeAssignment(changes: Partial<RolePermissionResponse> = {}): RolePermissionResponse {
    return {
      permissionId: 1,
      permissionCode: 'LISTAR_PRODUCTOS',
      permissionName: 'Listar productos',
      module: 'PRODUCTOS',
      description: 'Consulta de productos',
      status: 'ACTIVO',
      assignmentDate: '2026-12-02T10:00:00',
      ...changes
    };
  }

  function makePage(content: RolePermissionResponse[] = [],totalPages = content.length ? 1 : 0)
    : PageResponse<RolePermissionResponse> {
    return {
      content,
      totalElements: content.length,
      totalPages,
      size: 12,
      number: 0,
      first: true,
      last: totalPages <= 1,
      empty: content.length === 0
    };
  }

  function prepareSelection(): void {
    component.selectedRoleId = 1;
    component.permissions = [
      makePermission(),
      makePermission({
        permissionId: 2,
        permissionCode: 'CREAR_PRODUCTOS',
        permissionName: 'Crear productos'
      }),
      makePermission({
        permissionId: 3,
        permissionCode: 'LISTAR_USUARIOS',
        permissionName: 'Listar usuarios',
        module: 'USUARIOS'
      }),
      makePermission({
        permissionId: 4,
        permissionCode: 'ELIMINAR_PRODUCTOS',
        permissionName: 'Eliminar productos',
        status: 'INACTIVO'
      })
    ];
    component.rolePermissions = [makeAssignment()];
    component.openForm();
  }

  beforeEach(async () => {
    roleService = jasmine.createSpyObj<RoleService>(
      'RoleService', ['getRoles']
    );

    permissionService = jasmine.createSpyObj<PermissionService>(
      'PermissionService', ['getPermissions']
    );

    rolePermissionService = jasmine.createSpyObj<RolePermissionService>(
      'RolePermissionService',
      ['getRolePermissions', 'getRolePermissionsPage', 'assignPermissions']
    );

    roleService.getRoles.and.returnValue(of([makeRole()]));
    permissionService.getPermissions.and.returnValue(of([makePermission()]));
    rolePermissionService.getRolePermissions.and.returnValue(of([]));
    rolePermissionService.getRolePermissionsPage.and.returnValue(of(makePage()));
    rolePermissionService.assignPermissions.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RolePermissionsComponent],
      providers: [
        { provide: RoleService, useValue: roleService },
        { provide: PermissionService, useValue: permissionService },
        {
          provide: RolePermissionService,
          useValue: rolePermissionService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RolePermissionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe cargar los catálogos sin consultar asignaciones inicialmente', () => {
    expect(component).toBeTruthy();
    expect(roleService.getRoles).toHaveBeenCalledTimes(1);
    expect(permissionService.getPermissions).toHaveBeenCalledTimes(1);
    expect(component.roles).toEqual([makeRole()]);
    expect(component.permissions).toEqual([makePermission()]);
    expect(rolePermissionService.getRolePermissions).not.toHaveBeenCalled();
    expect(rolePermissionService.getRolePermissionsPage).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Selecciona un rol para consultar sus permisos.');
  });

  it('debe mostrar el error de carga de roles', () => {
    roleService.getRoles.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.loadRoles();

    expect(component.errorMessage).toBe('Error al cargar los roles.');
  });

  it('debe mostrar el error de carga de permisos', () => {
    permissionService.getPermissions.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.loadPermissions();

    expect(component.errorMessage).toBe('Error al cargar los permisos.');
  });

  it('debe cargar todas las asignaciones y su primera página al elegir rol', () => {
    rolePermissionService.getRolePermissions.and.returnValue(of([makeAssignment()]));
    rolePermissionService.getRolePermissionsPage.and.returnValue(of(makePage([makeAssignment()], 3)));
    component.selectedRoleId = 1;
    component.currentPage = 3;

    component.onRoleChange();

    expect(component.currentPage).toBe(1);
    expect(rolePermissionService.getRolePermissions).toHaveBeenCalledWith(1);
    expect(rolePermissionService.getRolePermissionsPage).toHaveBeenCalledWith(1, 0, 12, 'permission.permissionId,asc', '');
    expect(component.rolePermissions).toEqual([makeAssignment()]);
    expect(component.tablePermissions).toEqual([makeAssignment()]);
    expect(component.totalPages).toBe(3);
    expect(component.loading).toBeFalse();
  });

  it('debe limpiar las asignaciones al quitar la selección del rol', () => {
    component.rolePermissions = [makeAssignment()];
    component.tablePermissions = [makeAssignment()];
    component.totalPages = 3;
    component.selectedRoleId = null;

    component.onRoleChange();

    expect(component.rolePermissions).toEqual([]);
    expect(component.tablePermissions).toEqual([]);
    expect(component.totalPages).toBe(0);
    expect(rolePermissionService.getRolePermissions).not.toHaveBeenCalled();
    expect(rolePermissionService.getRolePermissionsPage)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar las asignaciones en la tabla', () => {
    component.selectedRoleId = 1;
    rolePermissionService.getRolePermissionsPage.and.returnValue(
      of(makePage([makeAssignment()]))
    );

    component.loadRolePermissionsPage();
    fixture.detectChanges();

    const row: HTMLTableRowElement =
      fixture.nativeElement.querySelector('tbody tr');

    expect(row.textContent).toContain('LISTAR_PRODUCTOS');
    expect(row.textContent).toContain('Listar productos');
    expect(row.textContent).toContain('PRODUCTOS');
    expect(row.textContent).toContain('ACTIVO');
  });

  it('debe deshabilitar la asignación sin un rol seleccionado', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.new-permission-button');

    expect(button.disabled).toBeTrue();
    expect(component.canAssignPermissions).toBeFalse();
  });

  [
    { status: 'ACTIVO', disabled: false },
    { status: 'INACTIVO', disabled: true }
  ].forEach(({ status, disabled }) => {
    it(`debe ajustar el botón de asignación para un rol ${status}`, () => {
      component.roles = [makeRole({ status })];
      component.selectedRoleId = 1;
      fixture.detectChanges();

      const button: HTMLButtonElement =
        fixture.nativeElement.querySelector('.new-permission-button');

      expect(button.disabled).toBe(disabled);
    });
  });

  it('debe iniciar la doble lista con todas las asignaciones del rol', () => {
    component.selectedRoleId = 1;
    component.rolePermissions = [
      makeAssignment(),
      makeAssignment({ permissionId: 2 })
    ];

    // La tabla puede mostrar solo una parte de las asignaciones.
    component.tablePermissions = [makeAssignment()];

    component.openForm();

    expect(component.showForm).toBeTrue();
    expect(component.selectedPermissionIds).toEqual([1, 2]);
  });

  it('debe rechazar la apertura del formulario sin rol', () => {
    component.openForm();

    expect(component.showForm).toBeFalse();
    expect(component.errorMessage).toBe('Selecciona un rol antes de asignar permisos.');
  });

  it('debe otorgar y quitar un permiso sin duplicarlo', () => {
    component.togglePermission(2);

    expect(component.isPermissionSelected(2)).toBeTrue();
    expect(component.selectedPermissionIds).toEqual([2]);

    component.togglePermission(2);

    expect(component.isPermissionSelected(2)).toBeFalse();
    expect(component.selectedPermissionIds).toEqual([]);
  });

  it('debe separar los asignados y excluir los inactivos de disponibles', () => {
    prepareSelection();

    expect(component.assignedPermissions.map(item => item.permissionId)).toEqual([1]);
    expect(component.availablePermissions.map(item => item.permissionId)).toEqual([2, 3]);
  });

  it('debe buscar disponibles por código ignorando espacios y mayúsculas', () => {
    prepareSelection();
    component.availableSearch = '  crear_productos  ';

    expect(component.visibleAvailablePermissions.map(item => item.permissionId)).toEqual([2]);
  });

  it('debe buscar asignados por ID', () => {
    prepareSelection();
    component.selectedPermissionIds = [1, 3];
    component.assignedSearch = '3';

    expect(component.visibleAssignedPermissions.map(item => item.permissionId)).toEqual([3]);
  });

  it('debe agrupar ambas listas por módulo', () => {
    prepareSelection();
    component.selectedPermissionIds = [1, 3];

    expect(component.availablePermissionsByModule.get('PRODUCTOS')?.map(item => item.permissionId)
    ).toEqual([2]);

    expect(component.assignedPermissionsByModule.get('PRODUCTOS')?.map(item => item.permissionId)
    ).toEqual([1]);

    expect(component.assignedPermissionsByModule.get('USUARIOS')?.map(item => item.permissionId)
    ).toEqual([3]);

  });

  it('debe otorgar únicamente los permisos disponibles visibles', () => {
    prepareSelection();
    component.availableSearch = 'CREAR_PRODUCTOS';

    component.moveVisiblePermissions(component.visibleAvailablePermissions);

    expect(component.selectedPermissionIds).toEqual([1, 2]);
    expect(component.isPermissionSelected(3)).toBeFalse();
    expect(component.isPermissionSelected(4)).toBeFalse();
  });

  it('debe quitar únicamente los permisos asignados visibles', () => {
    prepareSelection();
    component.selectedPermissionIds = [1, 2, 3];
    component.assignedSearch = 'PRODUCTOS';

    component.moveVisiblePermissions(component.visibleAssignedPermissions);

    expect(component.selectedPermissionIds).toEqual([3]);
  });

  it('debe cancelar sin guardar ni modificar las asignaciones originales', () => {
    prepareSelection();
    component.togglePermission(2);

    component.closeForm();

    expect(component.showForm).toBeFalse();
    expect(component.selectedPermissionIds).toEqual([]);
    expect(component.rolePermissions).toEqual([makeAssignment()]);
    expect(rolePermissionService.assignPermissions).not.toHaveBeenCalled();
  });

  it('debe alternar el orden conservando rol y búsqueda', () => {
    component.selectedRoleId = 1;
    component.searchTerm = 'PRODUCTOS';
    component.currentPage = 3;

    component.sortBy('permission.permissionName');

    expect(component.currentPage).toBe(1);
    expect(rolePermissionService.getRolePermissionsPage)
      .toHaveBeenCalledWith(1, 0, 12, 'permission.permissionName,asc', 'PRODUCTOS');

    component.sortBy('permission.permissionName');

    expect(rolePermissionService.getRolePermissionsPage)
      .toHaveBeenCalledWith(1, 0, 12, 'permission.permissionName,desc', 'PRODUCTOS');
  });

  it('debe buscar desde la primera página', () => {
    component.selectedRoleId = 1;
    component.currentPage = 3;
    component.searchTerm = 'PRODUCTOS';

    component.onSearchChange();

    expect(component.currentPage).toBe(1);
    expect(rolePermissionService.getRolePermissionsPage)
      .toHaveBeenCalledWith(1, 0, 12, 'permission.permissionId,asc', 'PRODUCTOS');
  });

  it('debe cambiar de página conservando rol búsqueda y orden', () => {
    component.selectedRoleId = 1;
    component.totalPages = 3;
    component.searchTerm = 'PRODUCTOS';
    component.sortColumn = 'permission.permissionName';
    component.sortDirection = 'desc';

    component.onPageChange(2);

    expect(component.currentPage).toBe(2);
    expect(rolePermissionService.getRolePermissionsPage)
      .toHaveBeenCalledWith(1, 1, 12, 'permission.permissionName,desc', 'PRODUCTOS');
  });

  [0, 4].forEach(page => {
    it(`debe ignorar la página fuera de rango ${page}`, () => {
      component.selectedRoleId = 1;
      component.totalPages = 3;

      component.onPageChange(page);

      expect(component.currentPage).toBe(1);
      expect(rolePermissionService.getRolePermissionsPage).not.toHaveBeenCalled();
    });
  });

  it('debe mostrar el error de carga de la tabla y finalizar la espera', () => {
    component.selectedRoleId = 1;
    rolePermissionService.getRolePermissionsPage.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.loadRolePermissionsPage();

    expect(component.errorMessage).toBe('Error al cargar los permisos paginados del rol.');
    expect(component.loading).toBeFalse();
  });

  it('debe mostrar el error de carga de las asignaciones completas', () => {
    component.selectedRoleId = 1;
    rolePermissionService.getRolePermissions.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.loadRolePermissions();

    expect(component.errorMessage).toBe('Error al cargar los permisos del rol.');
    expect(component.loading).toBeFalse();
  });

  it('debe guardar los IDs seleccionados y recargar la primera página', () => {
    prepareSelection();
    component.togglePermission(2);
    component.currentPage = 3;

    const response = [
      makeAssignment(),
      makeAssignment({
        permissionId: 2,
        permissionCode: 'CREAR_PRODUCTOS'
      })
    ];

    rolePermissionService.assignPermissions.and.returnValue(of(response));

    component.savePermissions();

    expect(rolePermissionService.assignPermissions).toHaveBeenCalledWith(1, { permissionIds: [1, 2] });
    expect(component.rolePermissions).toEqual(response);
    expect(component.showForm).toBeFalse();
    expect(component.loading).toBeFalse();
    expect(component.currentPage).toBe(1);
    expect(rolePermissionService.getRolePermissionsPage)
      .toHaveBeenCalledWith(1, 0, 12, 'permission.permissionId,asc', '');
  });

  it('debe permitir guardar una lista vacía para quitar todas las asignaciones', () => {
    prepareSelection();
    component.selectedPermissionIds = [];

    component.savePermissions();

    expect(rolePermissionService.assignPermissions).toHaveBeenCalledWith(1, { permissionIds: [] });
    expect(component.rolePermissions).toEqual([]);
    expect(component.showForm).toBeFalse();
  });

  it('debe deshabilitar guardar mientras la solicitud está pendiente', () => {
    const pending = new Subject<RolePermissionResponse[]>();
    rolePermissionService.assignPermissions.and.returnValue(pending);
    prepareSelection();

    component.savePermissions();
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.form-actions button:last-child'
      );

    expect(component.loading).toBeTrue();
    expect(button.disabled).toBeTrue();

    pending.next([makeAssignment()]);
    pending.complete();

    expect(component.loading).toBeFalse();
    expect(component.showForm).toBeFalse();
  });

  it('debe conservar la selección si el backend rechaza el guardado', () => {
    prepareSelection();
    component.togglePermission(2);
    rolePermissionService.assignPermissions.and.returnValue(
      throwError(() => ({
        error: { message: 'No se pueden asignar estos permisos' }
      }))
    );

    component.savePermissions();

    expect(component.errorMessage)
      .toBe('No se pueden asignar estos permisos');
    expect(component.loading).toBeFalse();
    expect(component.showForm).toBeTrue();
    expect(component.selectedPermissionIds).toEqual([1, 2]);
    expect(component.rolePermissions).toEqual([makeAssignment()]);
    expect(rolePermissionService.getRolePermissionsPage)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar un mensaje general si el error no contiene detalle', () => {
    prepareSelection();
    rolePermissionService.assignPermissions.and.returnValue(
      throwError(() => new Error('Error de conexión'))
    );

    component.savePermissions();

    expect(component.errorMessage).toBe('Error al asignar los permisos al rol.');
    expect(component.loading).toBeFalse();
    expect(component.showForm).toBeTrue();
  });

  it('debe evitar guardar sin un rol seleccionado', () => {
    component.selectedRoleId = null;

    component.savePermissions();

    expect(rolePermissionService.assignPermissions).not.toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });
});
