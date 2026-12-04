import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';

import { SuppliersComponent } from './suppliers.component';
import { SupplierService } from '../../service/supplier.service';
import { SupplierCreate } from '../../models/supplier-create';
import { SupplierResponse } from '../../models/supplier-response';
import { RoleAuthService } from '../../../../core/services/role-auth.service';

describe('SuppliersComponent', () => {
  let component: SuppliersComponent;
  let fixture: ComponentFixture<SuppliersComponent>;
  let supplierServiceMock: jasmine.SpyObj<SupplierService>;
  let roleAuthServiceMock: jasmine.SpyObj<RoleAuthService>;

  function makeData(changes: Partial<SupplierCreate> = {}): SupplierCreate {
    return {
      documentType: 'NIT',
      documentNumber: '0012345678',
      businessName: 'Distribuidora Central',
      contactName: 'Ana Lopez',
      phone: '12345678',
      email: 'ventas@example.com',
      address: 'Zona uno',
      ...changes
    };
  }

  function makeSupplier(changes: Partial<SupplierResponse> = {}): SupplierResponse {
    return {
      ...makeData(),
      supplierId: 1,
      supplierCode: 'PROV001',
      status: 'ACTIVO',
      creationDate: '2026-11-30T08:00:00',
      modificationDate: '2026-11-30T08:00:00',
      ...changes
    };
  }

  async function openSupplierForm(data: SupplierCreate): Promise<NgForm> {
    component.showForm = true;
    component.newSupplier = { ...data };

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
  }

  beforeEach(async () => {
    supplierServiceMock = jasmine.createSpyObj<SupplierService>(
      'SupplierService',
      ['getSuppliers', 'createSupplier', 'updateSupplier', 'changeStatus']
    );

    roleAuthServiceMock = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService',
      ['canAccess']
    );

    supplierServiceMock.getSuppliers.and.returnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: true
    }));

    roleAuthServiceMock.canAccess.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [SuppliersComponent],
      providers: [
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: RoleAuthService, useValue: roleAuthServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SuppliersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la primera pagina y ocultar la creacion sin permisos', () => {
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(0, 10, 'supplierCode,asc');
    expect(component.suppliers).toEqual([]);
    expect(component.totalPages).toBe(0);
    expect(component.totalElements).toBe(0);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No hay proveedores registrados.');
    expect(element.querySelector('.new-supplier-button')).toBeNull();
  });

  it('debe mostrar los proveedores recibidos en la tabla', () => {
    const supplier = makeSupplier();

    supplierServiceMock.getSuppliers.and.returnValue(of({
      content: [supplier],
      totalElements: 1,
      totalPages: 1,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: false
    }));

    component.loadSuppliers();
    fixture.detectChanges();

    expect(component.suppliers).toEqual([supplier]);
    expect(component.totalElements).toBe(1);
    expect(component.totalPages).toBe(1);

    const element: HTMLElement = fixture.nativeElement;
    const rows = element.querySelectorAll('.suppliers-table tbody tr');

    expect(rows.length).toHaveSize(1);
    expect(rows[0].textContent).toContain('PROV001');
    expect(rows[0].textContent).toContain('Distribuidora Central');
    expect(rows[0].textContent).toContain('ventas@example.com');
    expect(element.querySelector('.empty-suppliers')).toBeNull();
  });

  it('debe alternar el orden y volver a la primera pagina', () => {
    supplierServiceMock.getSuppliers.calls.reset();
    component.currentPage = 2;

    component.sortBy('businessName');

    expect(component.currentPage).toBe(0);
    expect(component.sortDirection).toBe('asc');
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(0, 10, 'businessName,asc');

    component.sortBy('businessName');

    expect(component.sortDirection).toBe('desc');
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledTimes(2);
    expect(supplierServiceMock.getSuppliers.calls.mostRecent().args).toEqual([0, 10, 'businessName,desc']);
  });

  it('debe cambiar de pagina conservando el orden', () => {
    supplierServiceMock.getSuppliers.calls.reset();
    component.totalPages = 3;
    component.sortColumn = 'businessName';
    component.sortDirection = 'desc';

    component.changePage(1);

    expect(component.currentPage).toBe(1);
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(1, 10, 'businessName,desc');
  });

  it('debe mostrar un mensaje si falla la carga', () => {
    supplierServiceMock.getSuppliers.and.returnValue(throwError(() => ({ status: 500 })));
    spyOn(console, 'error');

    component.loadSuppliers();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('No se pudieron cargar los proveedores');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se pudieron cargar los proveedores');
  });

  it('debe permitir abrir el formulario con permiso de crear', () => {
    roleAuthServiceMock.canAccess.and.callFake(operation => operation === 'CREAR_PROVEEDOR');
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>('.new-supplier-button');

    expect(button).not.toBeNull();
    button?.click();

    expect(component.showForm).toBeTrue();
    expect(component.editingSupplierId).toBeNull();
  });

  it('debe marcar los campos obligatorios y bloquear un formulario vacio', async () => {
    component.openForm();

    const form = await openSupplierForm(component.newSupplier);

    component.saveSupplier(form);

    expect(form.invalid).toBeTrue();
    expect(form.controls['documentNumber'].touched).toBeTrue();
    expect(form.controls['businessName'].touched).toBeTrue();
    expect(supplierServiceMock.createSupplier).not.toHaveBeenCalled();
    expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();
  });

  ['ABC123', '12-34', '12 34'].forEach(documentNumber => {
    it(`debe rechazar el documento no numerico ${documentNumber}`, async () => {
      const form = await openSupplierForm(makeData({ documentNumber }));

      component.saveSupplier(form);
      fixture.detectChanges();

      expect(form.controls['documentNumber'].hasError('pattern')).toBeTrue();
      expect(form.controls['documentNumber'].touched).toBeTrue();
      expect(supplierServiceMock.createSupplier).not.toHaveBeenCalled();
      expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();

      const element: HTMLElement = fixture.nativeElement;

      expect(element.textContent).toContain('El número de documento solo puede manejar dígitos');
    });
  });

  it('debe rechazar un correo invalido sin guardar', async () => {
    const form = await openSupplierForm(makeData({ email: 'correo-invalido' }));

    component.saveSupplier(form);

    expect(supplierServiceMock.createSupplier).not.toHaveBeenCalled();
    expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();
  });

  it('debe crear el proveedor conservando los ceros iniciales del documento', async () => {
    const data = makeData();

    supplierServiceMock.createSupplier.and.returnValue(of(makeSupplier()));
    supplierServiceMock.getSuppliers.calls.reset();

    const form = await openSupplierForm(data);

    expect(form.valid).toBeTrue();

    component.saveSupplier(form);

    expect(supplierServiceMock.createSupplier).toHaveBeenCalledOnceWith(data);
    expect(supplierServiceMock.createSupplier.calls.mostRecent().args[0].documentNumber).toBe('0012345678');
    expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newSupplier.documentNumber).toBe('');
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(0, 10, 'supplierCode,asc');
  });

  it('debe conservar el formulario si se rechaza la creacion', async () => {
    const data = makeData();

    supplierServiceMock.createSupplier.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El documento ya existe' }
      }))
    );
    spyOn(console, 'error');
    supplierServiceMock.getSuppliers.calls.reset();

    const form = await openSupplierForm(data);

    component.saveSupplier(form);

    expect(supplierServiceMock.createSupplier).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('El documento ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newSupplier).toEqual(data);
    expect(supplierServiceMock.getSuppliers).not.toHaveBeenCalled();
  });

  it('debe preparar la edicion con los datos del proveedor', () => {
    const supplier = makeSupplier();
    component.errorMessage = 'Error anterior';

    component.editSupplier(supplier);

    expect(component.editingSupplierId).toBe(supplier.supplierId);
    expect(component.showForm).toBeTrue();
    expect(component.errorMessage).toBe('');
    expect(component.newSupplier).toEqual(makeData());
    expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();
  });

  it('debe actualizar el proveedor sin crear otro', async () => {
    const data = makeData({ businessName: 'Distribuidora Actualizada' });

    supplierServiceMock.updateSupplier.and.returnValue(of(makeSupplier(data)) );
    supplierServiceMock.getSuppliers.calls.reset();

    component.editingSupplierId = 1;
    const form = await openSupplierForm(data);

    expect(form.valid).toBeTrue();

    component.saveSupplier(form);

    expect(supplierServiceMock.updateSupplier).toHaveBeenCalledOnceWith(1, data);
    expect(supplierServiceMock.createSupplier).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingSupplierId).toBeNull();
    expect(component.newSupplier.businessName).toBe('');
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(0, 10, 'supplierCode,asc');
  });

  it('debe conservar la edicion si falla la actualizacion', async () => {
    const data = makeData({ businessName: 'Distribuidora Actualizada' });

    supplierServiceMock.updateSupplier.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El correo ya existe' }
      }))
    );
    spyOn(console, 'error');
    supplierServiceMock.getSuppliers.calls.reset();

    component.editingSupplierId = 1;
    const form = await openSupplierForm(data);

    component.saveSupplier(form);

    expect(supplierServiceMock.updateSupplier).toHaveBeenCalledOnceWith(1, data);
    expect(component.errorMessageForm).toBe('El correo ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.editingSupplierId).toBe(1);
    expect(component.newSupplier).toEqual(data);
    expect(supplierServiceMock.getSuppliers).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', expected: 'INACTIVO' },
    { current: 'INACTIVO', expected: 'ACTIVO' }
  ].forEach(({ current, expected }) => {
    it(`debe cambiar el proveedor de ${current} a ${expected}`, () => {
      const supplier = makeSupplier({ status: current });

      supplierServiceMock.changeStatus.and.returnValue( of(makeSupplier({ status: expected })));
      supplierServiceMock.getSuppliers.calls.reset();

      component.changeStatus(supplier);

      expect(supplierServiceMock.changeStatus).toHaveBeenCalledOnceWith(supplier.supplierId,{ status: expected });
      expect(component.errorMessage).toBe('');
      expect(supplierServiceMock.getSuppliers).toHaveBeenCalledOnceWith(0, 10, 'supplierCode,asc');
    });
  });

  it('debe mostrar el rechazo de inactivacion por productos asociados', () => {
    const supplier = makeSupplier();
    const message = 'No se puede inactivar: tiene productos asociados';

    supplierServiceMock.changeStatus.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: message }
      }))
    );
    spyOn(console, 'error');
    supplierServiceMock.getSuppliers.calls.reset();

    component.changeStatus(supplier);
    fixture.detectChanges();

    expect(component.errorMessage).toBe(message);
    expect(supplier.status).toBe('ACTIVO');
    expect(supplierServiceMock.getSuppliers).not.toHaveBeenCalled();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain(message);
  });

  it('debe cancelar la edicion sin enviar cambios', () => {
    component.editSupplier(makeSupplier());
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingSupplierId).toBeNull();
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
    expect(component.newSupplier.documentNumber).toBe('');
    expect(component.newSupplier.businessName).toBe('');
    expect(supplierServiceMock.createSupplier).not.toHaveBeenCalled();
    expect(supplierServiceMock.updateSupplier).not.toHaveBeenCalled();
  });

  it('debe abrir el detalle y limpiarlo al cerrar', () => {
    const supplier = makeSupplier();

    component.viewSupplierDetails(supplier);

    expect(component.showDetails).toBeTrue();
    expect(component.detailTitle).toBe('Detalles del proveedor');
    expect(component.selectedSupplierDetails.find(field => field.label === 'Número de documento')?.value).toBe('0012345678');

    component.closeSupplierDetails();

    expect(component.showDetails).toBeFalse();
    expect(component.selectedSupplierDetails).toEqual([]);
  });
});
