import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ProductsComponent } from './products.component';
import { ProductService } from '../../services/product.service';
import { ProductCreate } from '../../models/product-create';
import { ProductResponse } from '../../models/product-response';
import { ProductFilters } from '../../models/product-filters';
import { CategoryService } from '../../../categories/services/category.service';
import { CategoryResponse } from '../../../categories/models/category-response';
import { SupplierService } from '../../../suppliers/service/supplier.service';
import { SupplierResponse } from '../../../suppliers/models/supplier-response';
import { RoleAuthService } from '../../../../core/services/role-auth.service';
import { PageResponse } from '../../../../shared/models/page-response';

describe('ProductsComponent', () => {
  let component: ProductsComponent;
  let fixture: ComponentFixture<ProductsComponent>;
  let productServiceMock: jasmine.SpyObj<ProductService>;
  let categoryServiceMock: jasmine.SpyObj<CategoryService>;
  let supplierServiceMock: jasmine.SpyObj<SupplierService>;
  let roleAuthServiceMock: jasmine.SpyObj<RoleAuthService>;

  function makeData(changes: Partial<ProductCreate> = {}): ProductCreate {
    return {
      productName: 'Leche',
      description: 'Leche entera',
      categoryId: 1,
      supplierId: 1,
      unitOfMeasure: 'LITRO',
      purchasePrice: 10,
      salePrice: 15,
      minimumStock: 5,
      maximumStock: 50,
      ...changes
    };
  }

  function makeProduct(changes: Partial<ProductResponse> = {}): ProductResponse {
    return {
      ...makeData(),
      productId: 1,
      productCode: 'PROD001',
      currentStock: 25,
      status: 'ACTIVO',
      creationDate: '2026-11-30T08:00:00',
      modificationDate: '2026-11-30T08:00:00',
      ...changes
    };
  }

  function makeCategory(): CategoryResponse {
    return {
      categoryId: 1,
      categoryCode: 'CAT001',
      categoryName: 'Lacteos',
      description: 'Productos lacteos',
      status: 'ACTIVO',
      creationDate: '2026-11-30T08:00:00',
      modificationDate: '2026-11-30T08:00:00'
    };
  }

  function makeSupplier(): SupplierResponse {
    return {
      supplierId: 1,
      supplierCode: 'PROV001',
      documentType: 'NIT',
      documentNumber: '0012345678',
      businessName: 'Distribuidora Central',
      contactName: 'Ana Lopez',
      phone: '12345678',
      email: 'ventas@example.com',
      address: 'Zona uno',
      status: 'ACTIVO',
      creationDate: '2026-11-30T08:00:00',
      modificationDate: '2026-11-30T08:00:00'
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

  function makeFilters(changes: Partial<ProductFilters> = {}): ProductFilters {
    return {
      page: 0,
      size: 10,
      productCode: '',
      productName: '',
      categoryId: 0,
      supplierId: 0,
      status: '',
      sort: 'productCode,asc',
      ...changes
    };
  }

  beforeEach(async () => {
    productServiceMock = jasmine.createSpyObj<ProductService>(
      'ProductService',
      ['getProducts', 'createProduct', 'updateProduct', 'changeStatus']
    );

    categoryServiceMock = jasmine.createSpyObj<CategoryService>(
      'CategoryService',
      ['getCategories']
    );

    supplierServiceMock = jasmine.createSpyObj<SupplierService>(
      'SupplierService',
      ['getSuppliers']
    );

    roleAuthServiceMock = jasmine.createSpyObj<RoleAuthService>(
      'RoleAuthService',
      ['canAccess']
    );

    productServiceMock.getProducts.and.returnValue(of(makePage<ProductResponse>([])));

    categoryServiceMock.getCategories.and.returnValue(of(makePage([makeCategory()])));

    supplierServiceMock.getSuppliers.and.returnValue(of(makePage([makeSupplier()])));

    roleAuthServiceMock.canAccess.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [ProductsComponent],
      providers: [
        { provide: ProductService, useValue: productServiceMock },
        { provide: CategoryService, useValue: categoryServiceMock },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: RoleAuthService, useValue: roleAuthServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe cargar el listado inicial y ocultar la creacion sin permisos', () => {
    expect(component).toBeTruthy();
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(makeFilters());
    expect(categoryServiceMock.getCategories).toHaveBeenCalledTimes(1);
    expect(supplierServiceMock.getSuppliers).toHaveBeenCalledTimes(1);
    expect(component.products).toEqual([]);
    expect(component.totalPages).toBe(0);
    expect(component.totalElements).toBe(0);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No hay productos registrados.');
    expect(element.querySelector('.new-product-button')).toBeNull();
  });

  it('debe mostrar los productos recibidos en la tabla', () => {
    const product = makeProduct();

    productServiceMock.getProducts.and.returnValue(of(makePage([product])));

    component.loadProducts();
    fixture.detectChanges();

    expect(component.products).toEqual([product]);
    expect(component.totalElements).toBe(1);
    expect(component.totalPages).toBe(1);

    const element: HTMLElement = fixture.nativeElement;
    const rows = element.querySelectorAll('.products-table tbody tr');

    expect(rows.length).toHaveSize(1);
    expect(rows[0].textContent).toContain('PROD001');
    expect(rows[0].textContent).toContain('Leche');
    expect(element.querySelector('.empty-products')).toBeNull();
  });

  it('debe alternar el orden y volver a la primera pagina', () => {
    productServiceMock.getProducts.calls.reset();
    component.currentPage = 2;

    component.sortBy('productName');

    expect(component.currentPage).toBe(0);
    expect(component.sortDirection).toBe('asc');
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(
      makeFilters({ sort: 'productName,asc' })
    );

    component.sortBy('productName');

    expect(component.sortDirection).toBe('desc');
    expect(productServiceMock.getProducts).toHaveBeenCalledTimes(2);
    expect(productServiceMock.getProducts.calls.mostRecent().args).toEqual([makeFilters({ sort: 'productName,desc' })]);
  });

  it('debe aplicar todos los filtros desde la primera pagina', () => {
    productServiceMock.getProducts.calls.reset();

    component.currentPage = 2;
    component.searchProductCode = 'PROD001';
    component.searchProductName = 'Leche';
    component.selectedCategoryId = 1;
    component.selectedSupplierId = 1;
    component.selectedStatus = 'ACTIVO';
    component.sortColumn = 'productName';
    component.sortDirection = 'desc';

    component.applyFilters();

    expect(component.currentPage).toBe(0);
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(
      makeFilters({
        productCode: 'PROD001',
        productName: 'Leche',
        categoryId: 1,
        supplierId: 1,
        status: 'ACTIVO',
        sort: 'productName,desc'
      })
    );
  });

  it('debe limpiar los filtros conservando el orden seleccionado', () => {
    productServiceMock.getProducts.calls.reset();

    component.currentPage = 2;
    component.searchProductCode = 'PROD001';
    component.searchProductName = 'Leche';
    component.selectedCategoryId = 1;
    component.selectedSupplierId = 1;
    component.selectedStatus = 'INACTIVO';
    component.sortColumn = 'productName';
    component.sortDirection = 'desc';

    component.clearFilters();

    expect(component.currentPage).toBe(0);
    expect(component.searchProductCode).toBe('');
    expect(component.searchProductName).toBe('');
    expect(component.selectedCategoryId).toBe(0);
    expect(component.selectedSupplierId).toBe(0);
    expect(component.selectedStatus).toBe('');
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(
      makeFilters({ sort: 'productName,desc' })
    );
  });

  it('debe cambiar de pagina conservando filtros y orden', () => {
    productServiceMock.getProducts.calls.reset();

    component.totalPages = 3;
    component.searchProductName = 'Leche';
    component.sortColumn = 'salePrice';
    component.sortDirection = 'desc';

    component.changePage(1);

    expect(component.currentPage).toBe(1);
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(
      makeFilters({
        page: 1,
        productName: 'Leche',
        sort: 'salePrice,desc'
      })
    );
  });

  [-1, 3].forEach(page => {
    it(`debe ignorar la pagina fuera de rango ${page}`, () => {
      productServiceMock.getProducts.calls.reset();
      component.totalPages = 3;

      component.changePage(page);

      expect(component.currentPage).toBe(0);
      expect(productServiceMock.getProducts).not.toHaveBeenCalled();
    });
  });

  it('debe mostrar un mensaje si falla la carga de productos', () => {

    productServiceMock.getProducts.and.returnValue(
      throwError(() => ({ status: 500 }))
    );

    spyOn(console, 'error');

    component.loadProducts();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('No se pudieron cargar los productos');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se pudieron cargar los productos');
  });

  it('debe ofrecer solo categorias y proveedores activos', () => {
    const category = makeCategory();
    const supplier = makeSupplier();

    categoryServiceMock.getCategories.and.returnValue(of(makePage([
      category,
      { ...category, categoryId: 2, status: 'INACTIVO' }
    ])));

    supplierServiceMock.getSuppliers.and.returnValue(of(makePage([
      supplier,
      { ...supplier, supplierId: 2, status: 'INACTIVO' }
    ])));

    component.loadCategories();
    component.loadSuppliers();

    expect(component.categories).toEqual([category]);
    expect(component.suppliers).toEqual([supplier]);
  });

  it('debe mostrar Nuevo Producto cuando tenga permiso de crear', () => {
    roleAuthServiceMock.canAccess.and.callFake(
      operation => operation === 'CREAR_PRODUCTO'
    );
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>(
      '.new-product-button'
    );

    expect(button).not.toBeNull();
    button?.click();

    expect(component.showForm).toBeTrue();
    expect(component.editingProductId).toBeNull();
  });

  it('debe mostrar stock actual cero sin un campo editable al crear', () => {
    component.currentStock = 25;

    component.openForm();
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const stockText = element.querySelector('dialog p')
      ?.textContent?.replace(/\s+/g, ' ').trim();

    expect(component.currentStock).toBe(0);
    expect(stockText).toBe('Stock actual: 0');
    expect(element.querySelector('[name="currentStock"]')).toBeNull();
  });

  it('debe mostrar el stock existente sin incluirlo en los datos editables', () => {
    const product = makeProduct({ currentStock: 25 });

    component.editProduct(product);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const stockText = element.querySelector('dialog p')
      ?.textContent?.replace(/\s+/g, ' ').trim();

    expect(component.editingProductId).toBe(1);
    expect(component.currentStock).toBe(25);
    expect(component.newProduct).toEqual(makeData());
    expect('currentStock' in component.newProduct).toBeFalse();
    expect(stockText).toBe('Stock actual: 25');
    expect(element.querySelector('[name="currentStock"]')).toBeNull();
  });

  const invalidCases: {
    name: string;
    changes: Partial<ProductCreate>;
    message: string;
  }[] = [
    {
      name: 'nombre vacio',
      changes: { productName: '   ' },
      message: 'Completa todos los campos obligatorios.'
    },
    {
      name: 'categoria sin seleccionar',
      changes: { categoryId: 0 },
      message: 'Completa todos los campos obligatorios.'
    },
    {
      name: 'proveedor sin seleccionar',
      changes: { supplierId: 0 },
      message: 'Completa todos los campos obligatorios.'
    },
    {
      name: 'unidad sin seleccionar',
      changes: { unitOfMeasure: '' },
      message: 'Completa todos los campos obligatorios.'
    },
    {
      name: 'precio de compra cero',
      changes: { purchasePrice: 0 },
      message: 'Los precios tienen que ser mayores a cero.'
    },
    {
      name: 'precio de venta cero',
      changes: { salePrice: 0 },
      message: 'Los precios tienen que ser mayores a cero.'
    },
    {
      name: 'venta menor que compra',
      changes: { salePrice: 9 },
      message: 'El precio de venta no puede ser menor que el precio de compra.'
    },
    {
      name: 'stock minimo negativo',
      changes: { minimumStock: -1 },
      message: 'Las cantidades de stock no pueden ser negativas.'
    },
    {
      name: 'stock maximo negativo',
      changes: { maximumStock: -1 },
      message: 'Las cantidades de stock no pueden ser negativas.'
    },
    {
      name: 'stock maximo igual al minimo',
      changes: { maximumStock: 5 },
      message: 'El stock máximo debe ser mayor que el stock mínimo.'
    },
    {
      name: 'stock maximo menor al minimo',
      changes: { maximumStock: 4 },
      message: 'El stock máximo debe ser mayor que el stock mínimo.'
    }
  ];

  invalidCases.forEach(({ name, changes, message }) => {
    it(`debe rechazar ${name} sin guardar`, () => {
      component.newProduct = makeData(changes);

      component.saveProduct();

      expect(component.errorMessageForm).toBe(message);
      expect(productServiceMock.createProduct).not.toHaveBeenCalled();
      expect(productServiceMock.updateProduct).not.toHaveBeenCalled();
    });
  });

  it('debe crear el producto sin enviar el stock actual', () => {
    const data = makeData();

    productServiceMock.createProduct.and.returnValue(
      of(makeProduct({ currentStock: 0 }))
    );
    productServiceMock.getProducts.calls.reset();

    component.newProduct = { ...data };
    component.currentStock = 25;
    component.showForm = true;

    component.saveProduct();

    expect(productServiceMock.createProduct).toHaveBeenCalledOnceWith(data);
    expect('currentStock' in productServiceMock.createProduct.calls.mostRecent().args[0]).toBeFalse();
    expect(productServiceMock.updateProduct).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.currentStock).toBe(0);
    expect(component.newProduct.productName).toBe('');
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(makeFilters());
  });

  it('debe aceptar stock maximo cero', () => {
    const data = makeData({ maximumStock: 0 });

    productServiceMock.createProduct.and.returnValue(
      of(makeProduct({ maximumStock: 0, currentStock: 0 }))
    );

    component.newProduct = { ...data };

    component.saveProduct();

    expect(productServiceMock.createProduct).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('');
  });

  it('debe conservar los datos si falla la creacion', () => {
    const data = makeData();

    productServiceMock.createProduct.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El producto ya existe' }
      }))
    );
    spyOn(console, 'error');
    productServiceMock.getProducts.calls.reset();

    component.newProduct = { ...data };
    component.showForm = true;

    component.saveProduct();

    expect(productServiceMock.createProduct).toHaveBeenCalledOnceWith(data);
    expect(component.errorMessageForm).toBe('El producto ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.newProduct).toEqual(data);
    expect(productServiceMock.getProducts).not.toHaveBeenCalled();
  });

  it('debe actualizar el producto sin modificar directamente su stock', () => {
    const data = makeData({ productName: 'Leche actualizada' });

    productServiceMock.updateProduct.and.returnValue(of(makeProduct(data)));
    productServiceMock.getProducts.calls.reset();

    component.editingProductId = 1;
    component.currentStock = 25;
    component.showForm = true;
    component.newProduct = { ...data };

    component.saveProduct();

    expect(productServiceMock.updateProduct).toHaveBeenCalledOnceWith(1, data);
    expect('currentStock' in productServiceMock.updateProduct.calls.mostRecent().args[1]).toBeFalse();
    expect(productServiceMock.createProduct).not.toHaveBeenCalled();
    expect(component.showForm).toBeFalse();
    expect(component.editingProductId).toBeNull();
    expect(component.currentStock).toBe(0);
    expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(makeFilters());
  });

  it('debe conservar la edicion si falla la actualizacion', () => {
    const data = makeData({ productName: 'Leche actualizada' });

    productServiceMock.updateProduct.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'El nombre ya existe' }
      }))
    );
    spyOn(console, 'log');
    productServiceMock.getProducts.calls.reset();

    component.editingProductId = 1;
    component.currentStock = 25;
    component.showForm = true;
    component.newProduct = { ...data };

    component.saveProduct();

    expect(productServiceMock.updateProduct).toHaveBeenCalledOnceWith(1, data);
    expect(component.errorMessageForm).toBe('El nombre ya existe');
    expect(component.showForm).toBeTrue();
    expect(component.editingProductId).toBe(1);
    expect(component.currentStock).toBe(25);
    expect(component.newProduct).toEqual(data);
    expect(productServiceMock.getProducts).not.toHaveBeenCalled();
  });

  [
    { current: 'ACTIVO', expected: 'INACTIVO' },
    { current: 'INACTIVO', expected: 'ACTIVO' }
  ].forEach(({ current, expected }) => {
    it(`debe cambiar el producto de ${current} a ${expected}`, () => {
      const product = makeProduct({ status: current });

      productServiceMock.changeStatus.and.returnValue(
        of(makeProduct({ status: expected }))
      );
      productServiceMock.getProducts.calls.reset();

      component.changeStatus(product);

      expect(productServiceMock.changeStatus).toHaveBeenCalledOnceWith(
        product.productId,
        { status: expected }
      );
      expect(productServiceMock.getProducts).toHaveBeenCalledOnceWith(makeFilters());
    });
  });

  it('debe mostrar el rechazo de un cambio de estado', () => {
    const product = makeProduct();

    productServiceMock.changeStatus.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'No se puede cambiar el estado' }
      }))
    );
    spyOn(console, 'log');
    productServiceMock.getProducts.calls.reset();

    component.changeStatus(product);
    fixture.detectChanges();

    expect(component.errorMessage).toBe('No se puede cambiar el estado');
    expect(product.status).toBe('ACTIVO');
    expect(productServiceMock.getProducts).not.toHaveBeenCalled();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('No se puede cambiar el estado');
  });

  it('debe cancelar la edicion y limpiar el formulario', () => {
    component.editProduct(makeProduct());
    component.errorMessage = 'Error anterior';
    component.errorMessageForm = 'Error del formulario';

    component.cancelForm();

    expect(component.showForm).toBeFalse();
    expect(component.editingProductId).toBeNull();
    expect(component.currentStock).toBe(0);
    expect(component.errorMessage).toBe('');
    expect(component.errorMessageForm).toBe('');
    expect(component.newProduct.productName).toBe('');
    expect(productServiceMock.createProduct).not.toHaveBeenCalled();
    expect(productServiceMock.updateProduct).not.toHaveBeenCalled();
  });

  it('debe abrir el detalle con categoria proveedor y stock y limpiarlo al cerrar', () => {
    component.viewProductDetails(makeProduct());

    expect(component.showDetails).toBeTrue();
    expect(component.detailTitle).toBe('Detalles del producto');
    expect(component.selectedProductDetails.find(field => field.label === 'Categoría')?.value).toBe('Lacteos');
    expect(component.selectedProductDetails.find(field => field.label === 'Proveedor')?.value).toBe('Distribuidora Central');
    expect(component.selectedProductDetails.find(field => field.label === 'Stock actual')?.value).toBe(25);

    component.closeProductDetails();

    expect(component.showDetails).toBeFalse();
    expect(component.selectedProductDetails).toEqual([]);
  });
});
