/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { PermissionsComponent } from './permissions.component';
import { PermissionService } from '../../services/permission.service';
import { PermissionResponse } from '../../models/permission-response';
import { PermissionCreate } from '../../models/permission-create';
import { PageResponse } from '../../../../shared/models/page-response';

describe('PermissionsComponent', () => {
  let component: PermissionsComponent;
  let fixture: ComponentFixture<PermissionsComponent>;
  let permissionService: jasmine.SpyObj<PermissionService>;

  function makeData(changes: Partial<PermissionCreate> = {}): PermissionCreate {
    return {
      permissionCode: 'LISTAR_PRODUCTOS',
      permissionName: 'Listar productos',
      module: 'PRODUCTOS',
      description: 'Permite consultar los productos',
      ...changes
    };
  }

  function makePermission(changes: Partial<PermissionResponse> = {}): PermissionResponse {
    return {
      permissionId: 1,
      permissionCode: 'LISTAR_PRODUCTOS',
      permissionName: 'Listar productos',
      module: 'PRODUCTOS',
      description: 'Permite consultar los productos',
      status: 'ACTIVO',
      creationDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T09:00:00',
      ...changes
    };
  }

  function makePage(content: PermissionResponse[] = [],totalPages = content.length ? 1 : 0): PageResponse<PermissionResponse> {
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
    permissionService = jasmine.createSpyObj<PermissionService>(
      'PermissionService',
      [
        'getPermissionsPage',
        'createPermission',
        'updatePermission',
        'changeStatus'
      ]
    );

    permissionService.getPermissionsPage.and.returnValue(of(makePage()));
    permissionService.createPermission.and.returnValue(of(makePermission()));
    permissionService.updatePermission.and.returnValue(of(makePermission()));
    permissionService.changeStatus.and.returnValue(of(makePermission()));

    await TestBed.configureTestingModule({
      imports: [PermissionsComponent],
      providers: [
        { provide: PermissionService, useValue: permissionService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PermissionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la primera página y mostrar el listado vacío', () => {
    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(0, 10, 'permissionId,asc', '');

    expect(fixture.nativeElement.querySelector('.empty-permissions').textContent).toContain('No hay permisos registrados.');
  });

  it('debe mostrar los datos del permiso en la tabla', () => {

    permissionService.getPermissionsPage.and.returnValue(of(makePage([makePermission()])));

    component.loadPermissions();
    fixture.detectChanges();

    const row: HTMLTableRowElement =
      fixture.nativeElement.querySelector('tbody tr');

    expect(row.textContent).toContain('LISTAR_PRODUCTOS');
    expect(row.textContent).toContain('Listar productos');
    expect(row.textContent).toContain('PRODUCTOS');
    expect(row.textContent).toContain('ACTIVO');
    expect(fixture.nativeElement.querySelector('.empty-permissions')).toBeNull();
  });

  it('debe alternar el orden conservando la búsqueda', () => {
    component.currentPage = 3;
    component.searchTerm = 'PRODUCTOS';

    component.sortBy('permissionName');

    expect(component.currentPage).toBe(1);
    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(0, 10, 'permissionName,asc', 'PRODUCTOS');

    component.sortBy('permissionName');
    fixture.detectChanges();

    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(0, 10, 'permissionName,desc', 'PRODUCTOS');

    const header: HTMLElement =
      fixture.nativeElement.querySelectorAll('thead th')[2];

    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(header.textContent).toContain('▼');
  });

  it('debe buscar desde la primera página conservando el orden', () => {
    component.currentPage = 3;
    component.sortColumn = 'permissionName';
    component.sortDirection = 'desc';

    component.onSearchChange('PRODUCTOS');

    expect(component.currentPage).toBe(1);
    expect(component.searchTerm).toBe('PRODUCTOS');
    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(0, 10, 'permissionName,desc', 'PRODUCTOS');
  });

  it('debe limpiar la búsqueda desde el botón', () => {
    component.searchTerm = 'PRODUCTOS';
    component.currentPage = 2;
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.clear-search');

    button.click();

    expect(component.searchTerm).toBe('');
    expect(component.currentPage).toBe(1);
    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(0, 10, 'permissionId,asc', '');
  });

  it('debe indicar cuando la búsqueda no tiene resultados', () => {
    component.onSearchChange('INEXISTENTE');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.empty-permissions').textContent
    ).toContain('No se encontraron resultados con la búsqueda.');
  });

  it('debe cambiar de página conservando búsqueda y orden', () => {
    component.totalPages = 3;
    component.searchTerm = 'PRODUCTOS';
    component.sortColumn = 'permissionName';
    component.sortDirection = 'desc';

    component.changePage(2);

    expect(component.currentPage).toBe(2);
    expect(permissionService.getPermissionsPage).toHaveBeenCalledWith(1, 10, 'permissionName,desc', 'PRODUCTOS');
  });

  [0, 4].forEach(page => {
    it(`debe ignorar la página fuera de rango ${page}`, () => {
      component.totalPages = 3;
      permissionService.getPermissionsPage.calls.reset();

      component.changePage(page);

      expect(component.currentPage).toBe(1);
      expect(permissionService.getPermissionsPage).not.toHaveBeenCalled();
    });
  });

  it('debe mostrar un mensaje si falla la carga', () => {
    spyOn(console, 'error');
    permissionService.getPermissionsPage.and.returnValue(throwError(() => new Error('Error de conexión')));

    component.loadPermissions();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.error-message').textContent)
      .toContain('No se pudieron cargar los permisos');
  });

  it('debe abrir un formulario limpio para crear un permiso', () => {
    component.editPermission(makePermission());
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.new-permission-button');

    button.click();
    fixture.detectChanges();

    expect(component.showForm).toBeTrue();
    expect(component.editingPermissionId).toBeNull();
    expect(component.newPermission).toEqual({
      permissionCode: '',
      permissionName: '',
      module: '',
      description: ''
    });
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
  });

  [
    {
      label: 'nombre vacío',
      changes: { permissionName: '' },
      message: 'El nombre del permiso es obligatorio.'
    },
    {
      label: 'nombre con espacios',
      changes: { permissionName: '   ' },
      message: 'El nombre del permiso es obligatorio.'
    },
    {
      label: 'código vacío',
      changes: { permissionCode: '' },
      message: 'El código del permiso es obligatorio.'
    },
    {
      label: 'código con espacios',
      changes: { permissionCode: '   ' },
      message: 'El código del permiso es obligatorio.'
    },
    {
      label: 'módulo vacío',
      changes: { module: '' },
      message: 'Debes seleccionar un módulo.'
    }
  ].forEach(({ label, changes, message }) => {
    it(`debe rechazar la creación con ${label}`, () => {
      component.newPermission = makeData(changes);

      component.savePermission();

      expect(component.errorMessageForm).toBe(message);
      expect(permissionService.createPermission).not.toHaveBeenCalled();
      expect(permissionService.updatePermission).not.toHaveBeenCalled();
    });
  });

  it('debe crear el permiso, cerrar el formulario y recargar', () => {
    const data = makeData();
    component.openForm();
    component.newPermission = { ...data };
    permissionService.getPermissionsPage.calls.reset();

    component.savePermission();

    expect(permissionService.createPermission).toHaveBeenCalledWith(data);
    expect(permissionService.updatePermission).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newPermission).toEqual({
      permissionCode: '',
      permissionName: '',
      module: '',
      description: ''
    });
    expect(permissionService.getPermissionsPage).toHaveBeenCalledTimes(1);
  });

  it('debe conservar los datos si falla la creación', () => {
    spyOn(console, 'error');
    permissionService.createPermission.and.returnValue(
      throwError(() => ({
        error: { error: 'El código del permiso ya existe' }
      }))
    );
    component.openForm();
    component.newPermission = makeData();
    permissionService.getPermissionsPage.calls.reset();

    component.savePermission();

    expect(component.errorMessageForm).toBe('El código del permiso ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newPermission).toEqual(makeData());
    expect(permissionService.getPermissionsPage).not.toHaveBeenCalled();
  });

  it('debe cargar los datos y deshabilitar el código al editar', async () => {
    component.editPermission(makePermission());
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.editingPermissionId).toBe(1);
    expect(component.showForm).toBeTrue();
    expect(component.newPermission).toEqual(makeData());

    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('#permissionCode');

    expect(input.disabled).toBeTrue();
    expect(input.value).toBe('LISTAR_PRODUCTOS');
  });

  it('debe actualizar sin enviar el código del permiso', () => {
    component.editPermission(makePermission());
    component.newPermission.permissionName = 'Consultar productos';
    permissionService.getPermissionsPage.calls.reset();

    component.savePermission();

    expect(permissionService.updatePermission).toHaveBeenCalledWith(1, {
      permissionName: 'Consultar productos',
      module: 'PRODUCTOS',
      description: 'Permite consultar los productos'
    });
    expect(permissionService.createPermission).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingPermissionId).toBeNull();
    expect(component.newPermission.permissionName).toBe('');
    expect(permissionService.getPermissionsPage).toHaveBeenCalledTimes(1);
  });

  it('debe rechazar la edición sin módulo', () => {
    component.editPermission(makePermission());
    component.newPermission.module = '';

    component.savePermission();

    expect(component.errorMessageForm).toBe('Debes seleccionar un módulo.');
    expect(permissionService.updatePermission).not.toHaveBeenCalled();
  });

  it('debe conservar los datos si falla la actualización', () => {
    spyOn(console, 'error');
    permissionService.updatePermission.and.returnValue(
      throwError(() => ({
        error: { error: 'No se pudo guardar el cambio' }
      }))
    );
    component.editPermission(makePermission());
    component.newPermission.permissionName = 'Consultar productos';
    permissionService.getPermissionsPage.calls.reset();

    component.savePermission();

    expect(component.errorMessageForm).toBe('No se pudo guardar el cambio');
    expect(component.showForm).toBeTrue();
    expect(component.editingPermissionId).toBe(1);
    expect(component.newPermission.permissionName).toBe('Consultar productos');
    expect(permissionService.getPermissionsPage).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', next: 'INACTIVO' },
    { current: 'INACTIVO', next: 'ACTIVO' }
  ].forEach(({ current, next }) => {
    it(`debe cambiar el estado de ${current} a ${next}`, () => {
      permissionService.getPermissionsPage.calls.reset();

      component.changeStatus(makePermission({ status: current }));

      expect(permissionService.changeStatus).toHaveBeenCalledWith(1, { status: next });
      expect(permissionService.getPermissionsPage).toHaveBeenCalledTimes(1);
    });
  });

  it('debe mostrar el error al rechazar el cambio de estado', () => {
    spyOn(console, 'error');
    permissionService.changeStatus.and.returnValue(
      throwError(() => ({
        error: { error: 'No se puede inactivar este permiso' }
      }))
    );
    permissionService.getPermissionsPage.calls.reset();

    component.changeStatus(makePermission());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.error-message').textContent).toContain('No se puede inactivar este permiso');
    expect(permissionService.getPermissionsPage).not.toHaveBeenCalled();

  });

  it('debe cancelar la edición sin guardar cambios', () => {
    component.editPermission(makePermission());

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingPermissionId).toBeNull();
    expect(component.newPermission).toEqual({
      permissionCode: '',
      permissionName: '',
      module: '',
      description: ''
    });
    expect(permissionService.createPermission).not.toHaveBeenCalled();
    expect(permissionService.updatePermission).not.toHaveBeenCalled();
  });
});
