/// <reference types="jasmine" />

import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { MovementsComponent } from './movements.component';
import { MovementService } from '../../services/movement.service';
import { MovementCreate } from '../../models/movement-create';
import { MovementResponse } from '../../models/movement-response';
import { MovementFilters } from '../../models/movement-filters';
import { ProductService } from '../../../products/services/product.service';
import { ProductResponse } from '../../../products/models/product-response';
import { UserService } from '../../../users/services/user.service';
import { UserResponse } from '../../../users/models/user-response';
import { AuthService } from '../../../auth/services/auth.service';
import { RoleAuthService } from '../../../../core/services/role-auth.service';
import { PageResponse } from '../../../../shared/models/page-response';

describe('MovementsComponent', () => {
  let component: MovementsComponent;
  let fixture: ComponentFixture<MovementsComponent>;
  let movementServiceMock: jasmine.SpyObj<MovementService>;
  let productServiceMock: jasmine.SpyObj<ProductService>;
  let userServiceMock: jasmine.SpyObj<UserService>;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let roleAuthServiceMock: jasmine.SpyObj<RoleAuthService>;

  function makeData(changes: Partial<MovementCreate> = {}): MovementCreate {
    return {
      movementType: 'ENTRADA',
      productId: 1,
      quantity: 5,
      referenceDocument: 'REF001',
      reason: 'Ingreso de mercaderia',
      ...changes
    };
  }

  function makeMovement(changes: Partial<MovementResponse> = {}): MovementResponse {
    return {
      ...makeData(),
      movementId: 1,
      productName: 'Leche',
      userId: 1,
      username: 'Herlin',
      movementDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T08:00:00',
      status: 'ACTIVO',
      ...changes
    };
  }

  function makeProduct(changes: Partial<ProductResponse> = {}): ProductResponse {
    return {
      productId: 1,
      productCode: 'PROD001',
      productName: 'Leche',
      description: 'Leche entera',
      categoryId: 1,
      supplierId: 1,
      unitOfMeasure: 'LITRO',
      purchasePrice: 10,
      salePrice: 15,
      currentStock: 20,
      minimumStock: 5,
      maximumStock: 50,
      status: 'ACTIVO',
      creationDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T08:00:00',
      ...changes
    };
  }

  function makeUser(): UserResponse {
    return {
      userId: 1,
      username: 'Herlin',
      password: '',
      firstNames: 'Herlin',
      lastNames: 'Gomez',
      email: 'herlin@example.com',
      phone: '12345678',
      roleId: 2,
      roleName: 'ASISTENTE',
      status: 'ACTIVO',
      failedAttempts: 0,
      creationDate: '2026-12-02T08:00:00',
      modificationDate: '2026-12-02T08:00:00'
    };
  }

  function makePage<T>(content: T[]): PageResponse<T> {
    return {
      content,
      totalElements: content.length,
      totalPages: content.length > 0 ? 1 : 0,
      size: 10,
      number: 0,
      first: true,
      last: true,
      empty: content.length === 0
    };
  }

  function makeFilters(changes: Partial<MovementFilters> = {}): MovementFilters {
    return {
      page: 0,
      size: 10,
      productId: 0,
      movementType: '',
      startDate: '',
      endDate: '',
      userId: 0,
      sort: 'movementId,asc',
      ...changes
    };
  }

  beforeEach(async () => {
    movementServiceMock = jasmine.createSpyObj<MovementService>(
      'MovementService',
      [
        'getMovements',
        'createMovement',
        'updateMovement',
        'changeStatus',
        'exportPdf'
      ]
    );

    productServiceMock = jasmine.createSpyObj<ProductService>(
      'ProductService',
      ['getProducts']
    );

    userServiceMock = jasmine.createSpyObj<UserService>(
      'UserService',
      ['getUsers']
    );

    authServiceMock = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['hasOperation']
    );

    roleAuthServiceMock = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService',
      ['canAccess']
    );

    movementServiceMock.getMovements.and.returnValue(of(makePage<MovementResponse>([])));
    productServiceMock.getProducts.and.returnValue(of(makePage([makeProduct()])));
    userServiceMock.getUsers.and.returnValue(of([makeUser()]));
    authServiceMock.hasOperation.and.returnValue(false);
    roleAuthServiceMock.canAccess.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [MovementsComponent],
      providers: [
        { provide: MovementService, useValue: movementServiceMock },
        { provide: ProductService, useValue: productServiceMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: RoleAuthService, useValue: roleAuthServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MovementsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe cargar movimientos sin consultar catalogos no autorizados', () => {
    expect(component).toBeTruthy();
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(makeFilters());
    expect(productServiceMock.getProducts).not.toHaveBeenCalled();
    expect(userServiceMock.getUsers).not.toHaveBeenCalled();
    expect(component.movements).toEqual([]);
    expect(component.totalElements).toBe(0);
    expect(component.totalPages).toBe(0);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No hay movimientos registrados.');
    expect(element.querySelector('.new-movement-button')).toBeNull();
    expect(element.querySelector('#selectedProductId')).toBeNull();
    expect(element.querySelector('#selectedUserId')).toBeNull();
  });

  it('debe mostrar los movimientos recibidos en la tabla', () => {
    const movement = makeMovement();

    movementServiceMock.getMovements.and.returnValue(of(makePage([movement])));

    component.loadMovements();
    fixture.detectChanges();

    expect(component.movements).toEqual([movement]);
    expect(component.totalElements).toBe(1);
    expect(component.totalPages).toBe(1);

    const element: HTMLElement = fixture.nativeElement;
    const rows = element.querySelectorAll('.movements-table tbody tr');

    expect(rows.length).toHaveSize(1);
    expect(rows[0].textContent).toContain('ENTRADA');
    expect(rows[0].textContent).toContain('Herlin');
    expect(element.querySelector('.empty-movements')).toBeNull();
  });

  it('debe alternar el orden y volver a la primera pagina', () => {
    movementServiceMock.getMovements.calls.reset();
    component.currentPage = 2;

    component.sortBy('quantity');

    expect(component.currentPage).toBe(0);
    expect(component.sortDirection).toBe('asc');
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(
      makeFilters({ sort: 'quantity,asc' })
    );

    component.sortBy('quantity');

    expect(component.sortDirection).toBe('desc');
    expect(movementServiceMock.getMovements).toHaveBeenCalledTimes(2);
    expect(movementServiceMock.getMovements.calls.mostRecent().args).toEqual([makeFilters({ sort: 'quantity,desc' })]);
  });

  it('debe aplicar todos los filtros desde la primera pagina', () => {
    movementServiceMock.getMovements.calls.reset();

    component.currentPage = 2;
    component.selectedProductId = 1;
    component.selectedMovementType = 'ENTRADA';
    component.startDate = '2026-12-01';
    component.endDate = '2026-12-02';
    component.selectedUserId = 1;
    component.sortColumn = 'movementDate';
    component.sortDirection = 'desc';

    component.applyFilters();

    expect(component.currentPage).toBe(0);
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(
      makeFilters({
        productId: 1,
        movementType: 'ENTRADA',
        startDate: '2026-12-01',
        endDate: '2026-12-02',
        userId: 1,
        sort: 'movementDate,desc'
      })
    );
  });

  it('debe limpiar filtros conservando el orden elegido', () => {
    movementServiceMock.getMovements.calls.reset();

    component.currentPage = 2;
    component.selectedProductId = 1;
    component.selectedMovementType = 'SALIDA';
    component.startDate = '2026-12-01';
    component.endDate = '2026-12-02';
    component.selectedUserId = 1;
    component.sortColumn = 'quantity';
    component.sortDirection = 'desc';

    component.clearFilters();

    expect(component.currentPage).toBe(0);
    expect(component.selectedProductId).toBe(0);
    expect(component.selectedMovementType).toBe('');
    expect(component.startDate).toBe('');
    expect(component.endDate).toBe('');
    expect(component.selectedUserId).toBe(0);
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(
      makeFilters({ sort: 'quantity,desc' })
    );
  });

  it('debe conservar filtros y orden al cambiar de pagina', () => {
    movementServiceMock.getMovements.calls.reset();

    component.totalPages = 3;
    component.selectedMovementType = 'ENTRADA';
    component.sortColumn = 'movementDate';
    component.sortDirection = 'desc';

    component.changePage(1);

    expect(component.currentPage).toBe(1);
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(
      makeFilters({
        page: 1,
        movementType: 'ENTRADA',
        sort: 'movementDate,desc'
      })
    );
  });

  [-1, 3].forEach(page => {
    it(`debe ignorar la pagina fuera de rango ${page}`, () => {
      movementServiceMock.getMovements.calls.reset();
      component.totalPages = 3;

      component.changePage(page);

      expect(component.currentPage).toBe(0);
      expect(movementServiceMock.getMovements).not.toHaveBeenCalled();
    });
  });

  it('debe mostrar un mensaje si falla la carga de movimientos', () => {
    movementServiceMock.getMovements.and.returnValue(throwError(() => ({ status: 500 })));
    spyOn(console, 'error');

    component.loadMovements();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('No se pudieron cargar los movimientos');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se pudieron cargar los movimientos');
  });

  it('debe cargar solo productos activos cuando tenga permiso', () => {
    const product = makeProduct();

    authServiceMock.hasOperation.and.callFake(operation => operation === 'LISTAR_PRODUCTOS');

    productServiceMock.getProducts.and.returnValue(of(makePage([
      product,
      makeProduct({ productId: 2, status: 'INACTIVO' })
    ])));

    component.loadProducts();

    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith({
      page: 0,
      size: 100
    });
    expect(component.products).toEqual([product]);
  });

  it('debe cargar usuarios cuando tenga permiso de consultarlos', () => {
    const user = makeUser();

    authServiceMock.hasOperation.and.callFake(
      operation => operation === 'LISTAR_USUARIOS'
    );

    component.loadUsers();

    expect(userServiceMock.getUsers).toHaveBeenCalledTimes(1);
    expect(component.users).toEqual([user]);
  });

  it('debe permitir abrir el formulario con permiso de crear', () => {
    authServiceMock.hasOperation.and.callFake(operation => operation === 'CREAR_MOVIMIENTO');
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>(
      '.new-movement-button'
    );

    expect(button).not.toBeNull();
    button?.click();

    expect(component.showForm).toBeTrue();
    expect(component.editingMovementId).toBeNull();
  });

  it('debe preparar la edicion con los datos del movimiento', () => {
    const movement = makeMovement();
    component.errorMessage = 'Error anterior';

    component.editMovement(movement);

    expect(component.showForm).toBeTrue();
    expect(component.editingMovementId).toBe(1);
    expect(component.errorMessage).toBe('');
    expect(component.newMovement).toEqual(makeData());
    expect(movementServiceMock.updateMovement).not.toHaveBeenCalled();
  });

  const invalidCases: {
    name: string;
    changes: Partial<MovementCreate>;
    message: string;
  }[] = [
    {
      name: 'tipo sin seleccionar',
      changes: { movementType: '' },
      message: 'Selecciona el tipo de movimiento y el producto.'
    },
    {
      name: 'producto sin seleccionar',
      changes: { productId: 0 },
      message: 'Selecciona el tipo de movimiento y el producto.'
    },
    {
      name: 'cantidad cero',
      changes: { quantity: 0 },
      message: 'La cantidad debe ser un número entero mayor que cero.'
    },
    {
      name: 'cantidad negativa',
      changes: { quantity: -1 },
      message: 'La cantidad debe ser un número entero mayor que cero.'
    },
    {
      name: 'cantidad decimal',
      changes: { quantity: 1.5 },
      message: 'La cantidad debe ser un número entero mayor que cero.'
    },
    {
      name: 'referencia vacia',
      changes: { referenceDocument: '   ' },
      message: 'El documento de referencia o motivo no pueden ser nulos.'
    },
    {
      name: 'motivo vacio',
      changes: { reason: '   ' },
      message: 'El documento de referencia o motivo no pueden ser nulos.'
    },
    {
      name: 'referencia mayor de treinta caracteres',
      changes: { referenceDocument: 'R'.repeat(31) },
      message: 'El documento de referencia tiene un máximo de 30 caracteres.'
    },
    {
      name: 'motivo mayor de doscientos cincuenta caracteres',
      changes: { reason: 'M'.repeat(251) },
      message: 'El motivo tiene un máximo de 250 caracteres.'
    }
  ];

  invalidCases.forEach(({ name, changes, message }) => {
    it(`debe rechazar ${name} sin guardar`, () => {
      component.newMovement = makeData(changes);

      component.saveMovement();

      expect(component.errorMessageForm).toBe(message);
      expect(movementServiceMock.createMovement).not.toHaveBeenCalled();
      expect(movementServiceMock.updateMovement).not.toHaveBeenCalled();
    });
  });

  ['SALIDA', 'AJUSTE_NEGATIVO'].forEach(movementType => {
    it(`debe rechazar ${movementType} superior al stock disponible`, () => {
      component.products = [makeProduct({ currentStock: 20 })];
      component.newMovement = makeData({
        movementType,
        quantity: 21
      });

      component.saveMovement();

      expect(component.errorMessageForm).toBe('La cantidad no puede superar el stock disponible.');
      expect(movementServiceMock.createMovement).not.toHaveBeenCalled();
      expect(movementServiceMock.updateMovement).not.toHaveBeenCalled();
    });
  });

  ['SALIDA', 'AJUSTE_NEGATIVO'].forEach(movementType => {
    it(`debe aceptar ${movementType} igual al stock disponible`, () => {
      const data = makeData({ movementType, quantity: 20 });

      component.products = [makeProduct({ currentStock: 20 })];
      component.newMovement = { ...data };

      movementServiceMock.createMovement.and.returnValue(of(makeMovement(data)));

      component.saveMovement();

      expect(movementServiceMock.createMovement).toHaveBeenCalledOnceWith(data);
      expect(component.errorMessageForm).toBe('');
    });
  });

  ['ENTRADA', 'AJUSTE_POSITIVO'].forEach(movementType => {
    it(`debe aceptar ${movementType} aunque supere el stock actual`, () => {
      const data = makeData({ movementType, quantity: 21 });

      component.products = [makeProduct({ currentStock: 20 })];
      component.newMovement = { ...data };

      movementServiceMock.createMovement.and.returnValue(of(makeMovement(data)));

      component.saveMovement();

      expect(movementServiceMock.createMovement).toHaveBeenCalledOnceWith(data);
      expect(component.errorMessageForm).toBe('');
    });
  });

  it('debe crear el movimiento limpiar el formulario y recargar', () => {
    const data = makeData();

    movementServiceMock.createMovement.and.returnValue(of(makeMovement()));
    movementServiceMock.getMovements.calls.reset();

    component.newMovement = { ...data };
    component.showForm = true;

    component.saveMovement();

    expect(movementServiceMock.createMovement).toHaveBeenCalledOnceWith(data);
    expect(movementServiceMock.updateMovement).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.newMovement).toEqual({
      movementType: '',
      productId: 0,
      quantity: 0,
      referenceDocument: '',
      reason: ''
    });
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(makeFilters());
  });

  it('debe conservar el formulario si falla la creacion', () => {
    const data = makeData();

    movementServiceMock.createMovement.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'No se puede registrar el movimiento' }
      }))
    );
    spyOn(console, 'error');
    movementServiceMock.getMovements.calls.reset();

    component.newMovement = { ...data };
    component.showForm = true;

    component.saveMovement();

    expect(movementServiceMock.createMovement).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('No se puede registrar el movimiento');
    expect(component.showForm).toBeTrue();
    expect(component.newMovement).toEqual(data);
    expect(movementServiceMock.getMovements).not.toHaveBeenCalled();
  });

  it('debe actualizar el movimiento sin crear otro', () => {
    const data = makeData({ quantity: 8, reason: 'Correccion de cantidad' });

    movementServiceMock.updateMovement.and.returnValue(
      of(makeMovement(data))
    );
    movementServiceMock.getMovements.calls.reset();

    component.editingMovementId = 1;
    component.showForm = true;
    component.newMovement = { ...data };

    component.saveMovement();

    expect(movementServiceMock.updateMovement).toHaveBeenCalledOnceWith(1, data);
    expect(movementServiceMock.createMovement).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingMovementId).toBeNull();
    expect(component.newMovement.quantity).toBe(0);
    expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(makeFilters());
  });

  it('debe conservar la edicion si falla la actualizacion', () => {
    const data = makeData({ quantity: 8 });

    movementServiceMock.updateMovement.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'No se puede actualizar el movimiento' }
      }))
    );
    spyOn(console, 'error');
    movementServiceMock.getMovements.calls.reset();

    component.editingMovementId = 1;
    component.showForm = true;
    component.newMovement = { ...data };

    component.saveMovement();

    expect(movementServiceMock.updateMovement).toHaveBeenCalledOnceWith(1, data);
    expect(component.errorMessageForm).toBe('No se puede actualizar el movimiento');
    expect(component.showForm).toBeTrue();
    expect(component.editingMovementId).toBe(1);
    expect(component.newMovement).toEqual(data);
    expect(movementServiceMock.getMovements).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', expected: 'INACTIVO' },
    { current: 'INACTIVO', expected: 'ACTIVO' }
  ].forEach(({ current, expected }) => {
    it(`debe cambiar el movimiento de ${current} a ${expected}`, () => {
      const movement = makeMovement({ status: current });

      movementServiceMock.changeStatus.and.returnValue(
        of(makeMovement({ status: expected }))
      );

      movementServiceMock.getMovements.calls.reset();

      component.changeStatus(movement);

      expect(movementServiceMock.changeStatus).toHaveBeenCalledOnceWith(
        movement.movementId,
        { status: expected }
      );
      expect(movementServiceMock.getMovements).toHaveBeenCalledOnceWith(makeFilters());
    });
  });

  it('debe mostrar el rechazo de un cambio de estado', () => {
    const movement = makeMovement();

    movementServiceMock.changeStatus.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'No se puede cambiar el estado' }
      }))
    );
    spyOn(console, 'error');
    movementServiceMock.getMovements.calls.reset();

    component.changeStatus(movement);
    fixture.detectChanges();

    expect(component.errorMessage).toBe('No se puede cambiar el estado');
    expect(movement.status).toBe('ACTIVO');
    expect(movementServiceMock.getMovements).not.toHaveBeenCalled();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('No se puede cambiar el estado');
  });

  it('debe cancelar la edicion sin enviar cambios', () => {
    component.editMovement(makeMovement());
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingMovementId).toBeNull();
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
    expect(component.newMovement.quantity).toBe(0);
    expect(component.newMovement.productId).toBe(0);
    expect(movementServiceMock.createMovement).not.toHaveBeenCalled();
    expect(movementServiceMock.updateMovement).not.toHaveBeenCalled();
  });

  it('debe abrir el detalle con producto y usuario y limpiarlo al cerrar', () => {
    component.products = [makeProduct()];
    component.users = [makeUser()];

    component.viewMovementDetails(makeMovement());

    expect(component.showDetails).toBeTrue();
    expect(component.detailTitle).toBe('Detalles del movimiento');
    expect(component.selectedMovementDetails.find(field => field.label === 'Producto')?.value).toBe('Leche');
    expect(component.selectedMovementDetails.find(field => field.label === 'Usuario')?.value).toBe('Herlin');
    expect(component.selectedMovementDetails.find(field => field.label === 'Cantidad')?.value).toBe(5);

    component.closeMovementDetails();

    expect(component.showDetails).toBeFalse();
    expect(component.selectedMovementDetails).toEqual([]);

  });

  it('no debe exportar PDF sin permiso', () => {

    component.exportPdf();

    expect(movementServiceMock.exportPdf).not.toHaveBeenCalled();
    expect(component.exportingPdf).toBeFalse();

  });

  it('no debe iniciar otra exportacion mientras una este pendiente', () => {

    authServiceMock.hasOperation.and.returnValue(true);

    const pending = new Subject<Blob>();
    movementServiceMock.exportPdf.and.returnValue(pending);

    component.exportPdf();

    expect(component.exportingPdf).toBeTrue();

    component.exportPdf();

    expect(movementServiceMock.exportPdf).toHaveBeenCalledTimes(1);

    pending.error(new Error('Exportacion rechazada'));

    expect(component.exportingPdf).toBeFalse();
  });

  it('debe exportar el PDF con los filtros y liberar su URL temporal', fakeAsync(() => {

    authServiceMock.hasOperation.and.returnValue(true);

    const pdf = new Blob(['PDF de prueba'], {
      type: 'application/pdf'
    });

    movementServiceMock.exportPdf.and.returnValue(of(pdf));

    const createUrlSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:pdf-prueba');
    const revokeUrlSpy = spyOn(URL, 'revokeObjectURL');
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click');
    const appendSpy = spyOn(document.body, 'appendChild').and.callThrough();

    component.selectedProductId = 1;
    component.selectedMovementType = 'ENTRADA';
    component.startDate = '2026-12-01';
    component.endDate = '2026-12-02';
    component.selectedUserId = 1;

    component.exportPdf();

    expect(movementServiceMock.exportPdf).toHaveBeenCalledOnceWith({
      productId: 1,
      movementType: 'ENTRADA',
      startDate: '2026-12-01',
      endDate: '2026-12-02',
      userId: 1
    });

    expect(createUrlSpy).toHaveBeenCalledOnceWith(pdf);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    const anchor = appendSpy.calls.mostRecent().args[0] as HTMLAnchorElement;

    expect(anchor.download).toBe('movimientos.pdf');
    expect(anchor.href).toBe('blob:pdf-prueba');
    expect(document.body.contains(anchor)).toBeFalse();
    expect(component.exportingPdf).toBeFalse();
    expect(revokeUrlSpy).not.toHaveBeenCalled();

    tick(1000);

    expect(revokeUrlSpy).toHaveBeenCalledOnceWith('blob:pdf-prueba');
  }));

  it('debe mostrar el error de exportacion y permitir reintentar', () => {
    authServiceMock.hasOperation.and.returnValue(true);
    movementServiceMock.exportPdf.and.returnValue(
      throwError(() => ({ status: 500 }))
    );

    component.exportPdf();
    fixture.detectChanges();

    expect(component.exportingPdf).toBeFalse();
    expect(component.errorMessage).toBe('No se pudo exportar el PDF');

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('No se pudo exportar el PDF');
  });
});
