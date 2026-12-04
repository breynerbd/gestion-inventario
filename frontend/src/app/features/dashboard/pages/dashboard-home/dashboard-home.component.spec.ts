import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Chart } from 'chart.js';
import { of, Subject, throwError } from 'rxjs';

import { DashboardHomeComponent } from './dashboard-home.component';
import { DashboardService } from '../../services/dashboard.service';
import { LowStockProduct } from '../../models/low-stock-product';
import { MovementSummary } from '../../models/movement-summary';
import { ProductService } from '../../../products/services/product.service';
import { ProductResponse } from '../../../products/models/product-response';
import { MovementService } from '../../../stockMovements/services/movement.service';
import { CategoryService } from '../../../categories/services/category.service';
import { CategoryResponse } from '../../../categories/models/category-response';
import { SupplierService } from '../../../suppliers/service/supplier.service';
import { UserService } from '../../../users/services/user.service';
import { AuthService } from '../../../auth/services/auth.service';
import { RoleAuthService } from '../../../../core/services/role-auth.service';
import { PageResponse } from '../../../../shared/models/page-response';
import {SupplierResponse} from '../../../suppliers/models/supplier-response';
import {MovementResponse} from '../../../stockMovements/models/movement-response';

describe('DashboardHomeComponent', () => {
  let component: DashboardHomeComponent;
  let fixture: ComponentFixture<DashboardHomeComponent>;
  let dashboardService: jasmine.SpyObj<DashboardService>;
  let productService: jasmine.SpyObj<ProductService>;
  let movementService: jasmine.SpyObj<MovementService>;
  let categoryService: jasmine.SpyObj<CategoryService>;
  let supplierService: jasmine.SpyObj<SupplierService>;
  let userService: jasmine.SpyObj<UserService>;
  let authService: jasmine.SpyObj<AuthService>;
  let roleService: jasmine.SpyObj<RoleAuthService>;
  let router: Router;
  let previousAnimation: typeof Chart.defaults.animation;

  function makePage<T>(content: T[] = []): PageResponse<T> {
    return {
      content,
      totalElements: content.length,
      totalPages: content.length ? 1 : 0,
      size: 5,
      number: 0,
      first: true,
      last: true,
      empty: content.length === 0
    };
  }

  function makeAlert(changes: Partial<LowStockProduct> = {}): LowStockProduct {
    return {
      productId: 1,
      productCode: 'PRO001',
      productName: 'Leche',
      currentStock: 2,
      minimumStock: 10,
      ...changes
    };
  }

  function makeProduct(changes: Partial<ProductResponse> = {}): ProductResponse {
    return {
      productId: 1,
      productCode: 'PRO001',
      productName: 'Leche',
      description: 'Leche en caja',
      categoryId: 1,
      supplierId: 1,
      unitOfMeasure: 'LITRO',
      purchasePrice: 8,
      salePrice: 12,
      currentStock: 2,
      minimumStock: 10,
      maximumStock: 100,
      status: 'ACTIVO',
      creationDate: '2026-12-03T08:00:00',
      modificationDate: '2026-12-03T09:00:00',
      ...changes
    };
  }

  function makeCategory(changes: Partial<CategoryResponse> = {}): CategoryResponse {
    return {
      categoryId: 1,
      categoryCode: 'CAT001',
      categoryName: 'Lacteos',
      description: 'Productos lácteos',
      status: 'ACTIVO',
      creationDate: '2026-12-03T08:00:00',
      modificationDate: '2026-12-03T09:00:00',
      ...changes
    };
  }

  function enableReports(allowProductDetails = false): void {
    authService.hasOperation.and.callFake(operation =>
      operation === 'VER_REPORTES' ||
      (allowProductDetails && operation === 'LISTAR_PRODUCTOS')
    );

    // Primero renderizamos los canvas.
    fixture.detectChanges();

    // La primera ejecución del ciclo de vida ocurrió sin permisos.
    component.ngAfterViewInit();
    fixture.detectChanges();
  }

  function chartAt(index: number): Chart {
    const canvas: HTMLCanvasElement =
      fixture.nativeElement.querySelectorAll('canvas')[index];

    const chart = Chart.getChart(canvas);

    if (!chart) {
      throw new Error(`No se creó el gráfico ${index}`);
    }

    return chart;
  }

  beforeAll(() => {
    previousAnimation = Chart.defaults.animation;
    Chart.defaults.animation = false;
  });

  afterAll(() => {
    Chart.defaults.animation = previousAnimation;
  });

  beforeEach(async () => {
    dashboardService = jasmine.createSpyObj<DashboardService>(
      'DashboardService',
      [
        'getLowStockProducts',
        'getMovementsSummary',
        'getProductsCount',
        'getActiveProducts',
        'getActiveSuppliers',
        'getInventoryValue',
        'getInventoryInvestment',
        'getMovementsValue',
        'getProductsByMovements',
        'getProductsByCategory'
      ]
    );

    productService = jasmine.createSpyObj<ProductService>(
      'ProductService', ['getProducts', 'getProductById']
    );

    movementService = jasmine.createSpyObj<MovementService>(
      'MovementService', ['getMovements']
    );

    categoryService = jasmine.createSpyObj<CategoryService>(
      'CategoryService', ['getCategories']
    );

    supplierService = jasmine.createSpyObj<SupplierService>(
      'SupplierService', ['getSuppliers']
    );

    userService = jasmine.createSpyObj<UserService>(
      'UserService', ['getUsers']
    );

    authService = jasmine.createSpyObj<AuthService>(
      'AuthService', ['hasOperation']
    );

    roleService = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService', ['isOperator', 'isAdmin', 'isSupervisor']
    );

    dashboardService.getLowStockProducts.and.returnValue(of([]));
    dashboardService.getMovementsSummary.and.returnValue(of([]));
    dashboardService.getProductsCount.and.returnValue(of([]));
    dashboardService.getActiveProducts.and.returnValue(of(7));
    dashboardService.getActiveSuppliers.and.returnValue(of(5));
    dashboardService.getInventoryValue.and.returnValue(of(1000));
    dashboardService.getInventoryInvestment.and.returnValue(of(700));
    dashboardService.getMovementsValue.and.returnValue(of(300));
    dashboardService.getProductsByMovements.and.returnValue(of(20));
    dashboardService.getProductsByCategory.and.returnValue(of(makePage<ProductResponse>()));

    productService.getProducts.and.returnValue(of(makePage<ProductResponse>()));
    productService.getProductById.and.returnValue(of(makeProduct()));
    movementService.getMovements.and.returnValue(of(makePage<MovementResponse>()));
    categoryService.getCategories.and.returnValue(of(makePage<CategoryResponse>()));
    supplierService.getSuppliers.and.returnValue(of(makePage<SupplierResponse>()));
    userService.getUsers.and.returnValue(of([]));

    authService.hasOperation.and.returnValue(false);
    roleService.isOperator.and.returnValue(false);
    roleService.isAdmin.and.returnValue(true);
    roleService.isSupervisor.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [DashboardHomeComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: dashboardService },
        { provide: ProductService, useValue: productService },
        { provide: MovementService, useValue: movementService },
        { provide: CategoryService, useValue: categoryService },
        { provide: SupplierService, useValue: supplierService },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: authService },
        { provide: RoleAuthService, useValue: roleService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(DashboardHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debe evitar cargar reportes sin autorización', () => {
    expect(component).toBeTruthy();
    expect(dashboardService.getActiveProducts).not.toHaveBeenCalled();
    expect(dashboardService.getLowStockProducts).not.toHaveBeenCalled();
    expect(dashboardService.getMovementsSummary).not.toHaveBeenCalled();
    expect(movementService.getMovements).not.toHaveBeenCalled();
    expect(categoryService.getCategories).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.dashboard-home')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Selecciona una opción del menú para continuar.');
  });

  it('debe cargar y mostrar los indicadores', () => {
    dashboardService.getLowStockProducts.and.returnValue(of([makeAlert()]));

    enableReports();

    expect(component.totalProducts).toBe(7);
    expect(component.totalSuppliers).toBe(5);
    expect(component.lowStockProducts).toBe(1);
    expect(component.inventoryValue).toBe(1000);
    expect(component.inventoryInvestment).toBe(700);
    expect(component.movementsValue).toBe(300);
    expect(component.countProducts).toBe(20);

    const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.indicator-card');

    const productsCard = Array.from(cards).find(card => card.textContent?.includes('Productos activos'));

    expect(productsCard?.querySelector('h3')?.textContent?.trim()).toBe('7');
    expect(dashboardService.getMovementsSummary).toHaveBeenCalledWith(undefined, undefined, 'DAY');
  });

  it('debe mostrar al operador sus indicadores correspondientes', () => {
    roleService.isOperator.and.returnValue(true);
    roleService.isAdmin.and.returnValue(false);
    roleService.isSupervisor.and.returnValue(false);

    enableReports();

    const text = fixture.nativeElement.querySelector('.indicators').textContent;

    expect(text).not.toContain('Inversión del inventario');
    expect(text).not.toContain('Valor del inventario');
    expect(text).toContain('Ganancia en ventas');
    expect(text).toContain('Unidades ingresadas');
  });

  it('debe mostrar al administrador los indicadores de inventario', () => {
    enableReports();

    const text = fixture.nativeElement.querySelector('.indicators').textContent;

    expect(text).toContain('Inversión del inventario');
    expect(text).toContain('Valor del inventario');
    expect(text).not.toContain('Ganancia en ventas');
    expect(text).not.toContain('Unidades ingresadas');
  });

  it('debe mostrar el mensaje cuando no hay alertas', () => {
    enableReports();

    expect(component.totalAlertPages).toBe(0);
    expect(fixture.nativeElement.querySelector('.alerts-panel').textContent)
      .toContain('No hay productos con stock bajo.');
  });

  it('debe paginar las alertas de ocho en ocho', () => {
    const alerts = Array.from({ length: 9 }, (_, index) =>
      makeAlert({
        productId: index + 1,
        productName: `Producto ${index + 1}`
      })
    );

    dashboardService.getLowStockProducts.and.returnValue(of(alerts));
    enableReports();

    expect(component.totalAlertPages).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.alert-card').length).toHaveSize(8);

    component.changeAlertPage(2);
    fixture.detectChanges();

    expect(component.paginatedLowStockProducts).toEqual([alerts[8]]);
    expect(fixture.nativeElement.querySelectorAll('.alert-card').length).toHaveSize(1);
    expect(fixture.nativeElement.querySelector('.alert-card').textContent).toContain('Producto 9');
  });

  it('debe ocultar y bloquear el detalle sin permiso de productos', () => {
    dashboardService.getLowStockProducts.and.returnValue(
      of([makeAlert()])
    );

    enableReports();

    expect(fixture.nativeElement.querySelector('.view-product-button')).toBeNull();

    component.viewProductDetails(1);

    expect(productService.getProductById).not.toHaveBeenCalled();
    expect(component.showProductDetails).toBeFalse();
  });

  it('debe abrir el detalle desde una alerta', () => {
    dashboardService.getLowStockProducts.and.returnValue(
      of([makeAlert()])
    );

    enableReports(true);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.view-product-button');

    button.click();
    fixture.detectChanges();

    expect(productService.getProductById).toHaveBeenCalledWith(1);
    expect(component.showProductDetails).toBeTrue();
    expect(component.selectedProductDetails).toContain({
      label: 'Stock actual',
      value: 2
    });

    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');

    expect(dialog.textContent).toContain('Detalle del producto');
    expect(dialog.textContent).toContain('PRO001');
    expect(dialog.textContent).toContain('Leche');
  });

  it('debe impedir solicitudes duplicadas mientras carga el detalle', () => {
    const pending = new Subject<ProductResponse>();
    productService.getProductById.and.returnValue(pending);
    dashboardService.getLowStockProducts.and.returnValue(
      of([makeAlert()])
    );

    enableReports(true);

    component.viewProductDetails(1);
    component.viewProductDetails(1);
    fixture.detectChanges();

    expect(productService.getProductById).toHaveBeenCalledTimes(1);
    expect(component.productDetailsLoading).toBeTrue();
    expect(fixture.nativeElement.querySelector('.view-product-button').disabled).toBeTrue();
    expect(fixture.nativeElement.querySelector('.alerts-panel').textContent).toContain('Cargando detalle del producto...');

    pending.next(makeProduct());
    pending.complete();

    expect(component.productDetailsLoading).toBeFalse();
    expect(component.showProductDetails).toBeTrue();
  });

  it('debe mostrar el error del detalle y permitir reintentar', () => {
    productService.getProductById.and.returnValues(
      throwError(() => new Error('Error de conexión')),
      of(makeProduct())
    );
    enableReports(true);

    component.viewProductDetails(1);
    fixture.detectChanges();

    expect(component.productDetailsLoading).toBeFalse();
    expect(component.showProductDetails).toBeFalse();
    expect(
      fixture.nativeElement.querySelector('.product-details-error').textContent
    ).toContain('No se pudo cargar el detalle del producto.');

    component.viewProductDetails(1);

    expect(productService.getProductById).toHaveBeenCalledTimes(2);
    expect(component.productDetailsError).toBe('');
    expect(component.showProductDetails).toBeTrue();
  });

  it('debe mostrar un texto alternativo si el producto no tiene descripción', () => {
    productService.getProductById.and.returnValue(of(makeProduct({ description: '' })));
    enableReports(true);

    component.viewProductDetails(1);

    expect(component.selectedProductDetails).toContain({
      label: 'Descripción',
      value: 'Sin descripción'
    });
  });

  it('debe cerrar y limpiar el detalle del producto', () => {
    enableReports(true);
    component.viewProductDetails(1);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.detail-modal .close-button');

    button.click();
    fixture.detectChanges();

    expect(component.showProductDetails).toBeFalse();
    expect(component.selectedProductDetails).toEqual([]);
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
  });

  it('debe enviar fechas y agrupación al filtrar movimientos', () => {
    enableReports();
    dashboardService.getMovementsSummary.calls.reset();

    component.startDate = '2026-12-01';
    component.endDate = '2026-12-03';
    component.groupBy = 'MONTH';

    component.applyMovementFilters();

    expect(dashboardService.getMovementsSummary).toHaveBeenCalledWith('2026-12-01', '2026-12-03', 'MONTH');
  });

  it('debe rechazar un rango de fechas invertido', () => {
    enableReports();
    dashboardService.getMovementsSummary.calls.reset();

    component.startDate = '2026-12-03';
    component.endDate = '2026-12-01';

    component.applyMovementFilters();

    expect(dashboardService.getMovementsSummary).not.toHaveBeenCalled();
  });

  it('debe omitir las fechas cuando están vacías', () => {
    enableReports();
    dashboardService.getMovementsSummary.calls.reset();

    component.startDate = '';
    component.endDate = '';
    component.groupBy = 'WEEK';

    component.applyMovementFilters();

    expect(dashboardService.getMovementsSummary).toHaveBeenCalledWith(undefined, undefined, 'WEEK');
  });

  it('debe representar las entradas y salidas en el gráfico', () => {
    const summary: MovementSummary[] = [
      { date: '2026-12-01', entries: 4, exits: 2 },
      { date: '2026-12-02', entries: 6, exits: 3 }
    ];

    dashboardService.getMovementsSummary.and.returnValue(of(summary));
    enableReports();

    const chart = chartAt(1);

    expect(chart.data.labels).toEqual(['2026-12-01', '2026-12-02']);
    expect(chart.data.datasets[0].data).toEqual([4, 6]);
    expect(chart.data.datasets[1].data).toEqual([2, 3]);
  });

  it('debe ordenar el gráfico de stock por existencias sin alterar las alertas', () => {
    const alerts = [
      makeAlert({ productId: 1, productName: 'Leche', currentStock: 5 }),
      makeAlert({ productId: 2, productName: 'Pan', currentStock: 0 }),
      makeAlert({ productId: 3, productName: 'Arroz', currentStock: 2 })
    ];

    dashboardService.getLowStockProducts.and.returnValue(of(alerts));
    enableReports();

    expect(chartAt(0).data.labels).toEqual(['Pan', 'Arroz', 'Leche']);
    expect(chartAt(0).data.datasets[0].data).toEqual([0, 2, 5]);
    expect(component.lowStockProductsList).toEqual(alerts);
    expect(component.lowStockProductsList[0].productName).toBe('Leche');
  });

  it('debe filtrar el gráfico para mostrar únicamente stock vacío', () => {
    dashboardService.getLowStockProducts.and.returnValue(of([
      makeAlert(),
      makeAlert({ productId: 2, productName: 'Pan', currentStock: 0 })
    ]));

    enableReports();
    component.stockFilter = 1;

    component.onStockFilterChange();

    expect(chartAt(0).data.labels).toEqual(['Pan']);
    expect(chartAt(0).data.datasets[0].data).toEqual([0]);
  });

  it('debe excluir del gráfico los productos sin existencias', () => {
    dashboardService.getLowStockProducts.and.returnValue(of([
      makeAlert(),
      makeAlert({ productId: 2, productName: 'Pan', currentStock: 0 })
    ]));

    enableReports();
    component.stockFilter = 2;

    component.onStockFilterChange();

    expect(chartAt(0).data.labels).toEqual(['Leche']);
    expect(chartAt(0).data.datasets[0].data).toEqual([2]);
  });

  it('debe limitar los productos mostrados en el gráfico de stock', () => {
    dashboardService.getLowStockProducts.and.returnValue(of([
      makeAlert({ productId: 1, currentStock: 5 }),
      makeAlert({ productId: 2, productName: 'Pan', currentStock: 0 }),
      makeAlert({ productId: 3, productName: 'Arroz', currentStock: 2 })
    ]));

    enableReports();
    component.stockLimit = 1;

    component.onStockFilterChange();

    expect(chartAt(0).data.labels).toEqual(['Pan']);
    expect(component.lowStockProductsList.length).toHaveSize(3);
  });

  it('debe conservar en el selector las categorías activas presentes en el resumen', () => {
    categoryService.getCategories.and.returnValue(of(makePage([
      makeCategory(),
      makeCategory({
        categoryId: 2,
        categoryName: 'Inactiva',
        status: 'INACTIVO'
      }),
      makeCategory({
        categoryId: 3,
        categoryName: 'Sin productos'
      })
    ])));

    dashboardService.getProductsCount.and.returnValue(of([
      { categoryName: 'Lacteos', productCount: 3 },
      { categoryName: 'Inactiva', productCount: 1 }
    ]));

    enableReports();

    expect(categoryService.getCategories).toHaveBeenCalledWith(0, 100);
    expect(component.categories.map(category => category.categoryName)).toEqual(['Lacteos']);
    expect(component.selectedCategoryId).toBe(0);
  });

  it('debe representar solo los productos con stock de la categoría elegida', () => {
    enableReports();

    dashboardService.getProductsByCategory.and.returnValue(of(makePage([
      makeProduct(),
      makeProduct({
        productId: 2,
        productName: 'Yogur',
        currentStock: 0
      })
    ])));

    component.selectedCategoryId = 1;
    component.onCategoryChange();

    expect(dashboardService.getProductsByCategory).toHaveBeenCalledWith(1);
    expect(chartAt(2).data.labels).toEqual(['Leche']);
    expect(chartAt(2).data.datasets[0].data).toEqual([2]);
  });

  it('debe representar el resumen al elegir todas las categorías', () => {
    enableReports();

    dashboardService.getProductsCount.and.returnValue(of([
      { categoryName: 'Lacteos', productCount: 3 },
      { categoryName: 'Granos', productCount: 5 }
    ]));

    component.selectedCategoryId = 0;
    component.onCategoryChange();

    expect(chartAt(2).data.labels).toEqual(['Lacteos', 'Granos']);
    expect(chartAt(2).data.datasets[0].data).toEqual([3, 5]);
  });

  it('debe destruir el gráfico de categorías al quitar la selección', () => {
    enableReports();

    const canvas: HTMLCanvasElement =
      fixture.nativeElement.querySelectorAll('canvas')[2];

    expect(Chart.getChart(canvas)).toBeDefined();

    component.selectedCategoryId = null;
    component.onCategoryChange();

    expect(Chart.getChart(canvas)).toBeUndefined();
  });

  it('debe consultar los cinco movimientos recientes por modificación', () => {
    enableReports();

    expect(movementService.getMovements).toHaveBeenCalledWith({
      page: 0,
      size: 5,
      sort: 'modificationDate,desc'
    });

    expect(fixture.nativeElement.querySelector('.movements-table').textContent).toContain('No hay registros recientes.');
  });

  it('debe cargar productos recientes al cambiar la tabla', () => {
    enableReports();

    productService.getProducts.and.returnValue(of(makePage([makeProduct()])));

    component.tableOption = 'products';
    component.onTableOptionChange();
    fixture.detectChanges();

    expect(productService.getProducts).toHaveBeenCalledWith({
      page: 0,
      size: 5,
      sort: 'modificationDate,desc'
    });
    expect(component.latestProducts).toEqual([makeProduct()]);
    expect(fixture.nativeElement.querySelector('.movements-table').textContent).toContain('Leche');
  });

  [
    { option: 'movements', route: '/dashboard/movements' },
    { option: 'products', route: '/dashboard/products' },
    { option: 'categories', route: '/dashboard/categories' },
    { option: 'users', route: '/dashboard/users' },
    { option: 'suppliers', route: '/dashboard/suppliers' }
  ].forEach(({ option, route }) => {
    it(`debe navegar al listado completo de ${option}`, () => {
      const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
      component.tableOption = option;

      component.viewAllMovements();

      expect(navigateSpy).toHaveBeenCalledWith([route]);
    });
  });

  it('debe conservar los otros indicadores si falla uno de ellos', () => {
    const error = new Error('Error de conexión');
    const consoleSpy = spyOn(console, 'error');

    dashboardService.getActiveProducts.and.returnValue(throwError(() => error));

    enableReports();

    expect(component.totalProducts).toBe(0);
    expect(component.totalSuppliers).toBe(5);
    expect(component.inventoryValue).toBe(1000);
    expect(consoleSpy).toHaveBeenCalledWith(
      'No se pudo obtener la cantidad de productos activos',
      error
    );
  });

  it('debe registrar el error del resumen sin borrar el gráfico anterior', () => {
    enableReports();

    const previousChart = chartAt(1);
    const consoleSpy = spyOn(console, 'error');
    const error = new Error('Error de conexión');

    dashboardService.getMovementsSummary.and.returnValue(
      throwError(() => error)
    );

    component.applyMovementFilters();

    expect(consoleSpy).toHaveBeenCalledWith(
      'Error al cargar el resumen de movimientos',
      error
    );
    expect(chartAt(1)).toBe(previousChart);
  });

  it('debe destruir los tres gráficos al destruir el componente', () => {
    enableReports();

    const charts = [chartAt(0), chartAt(1), chartAt(2)];
    const destroySpies = charts.map(chart => spyOn(chart, 'destroy').and.callThrough());

    fixture.destroy();

    destroySpies.forEach(destroySpy => {
      expect(destroySpy).toHaveBeenCalledTimes(1);
    });
  });
});
