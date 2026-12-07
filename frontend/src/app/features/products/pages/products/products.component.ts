import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ProductResponse } from '../../models/product-response';
import { ProductService } from '../../services/product.service';
import { SupplierResponse } from '../../../suppliers/models/supplier-response';
import { CategoryResponse } from '../../../categories/models/category-response';
import { CategoryService } from '../../../categories/services/category.service';
import { SupplierService } from '../../../suppliers/service/supplier.service';
import { FormsModule } from '@angular/forms';
import { ProductCreate } from '../../models/product-create';
import { ProductUpdate } from '../../models/product-update';
import { RoleAuthService } from '../../../../core/services/role-auth.service';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideCircleCheck, lucidePencil, lucidePlus, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { DetailModalComponent } from '../../../../shared/components/detail-modal/detail-modal.component';
import { DetailField } from '../../../../shared/models/detail-field';
import { DatePipe } from '@angular/common';
import { EMPTY, expand, reduce } from 'rxjs';

@Component({
  selector: 'app-products',
  imports: [FormsModule, NgIconComponent, DetailModalComponent],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [provideIcons({ lucideBan, lucideCircleCheck, lucidePencil, lucidePlus, lucideChevronLeft, lucideChevronRight })]
})
export class ProductsComponent implements OnInit {
  products: ProductResponse[] = [];
  categories: CategoryResponse[] = [];
  suppliers: SupplierResponse[] = [];
  selectedProductDetails: DetailField[] = [];

  showDetails = false;
  detailTitle = "";
  showForm = false;
  editingProductId: number | null = null;
  errorMessage = "";
  errorMessageForm = "";

  searchProductCode = "";
  searchProductName = "";
  selectedCategoryId = 0;
  selectedSupplierId = 0;
  selectedStatus = "";

  currentStock = 0;
  currentPage: number = 0;
  pageSize: number = 10;
  totalPages: number = 0;
  totalElements: number = 0;

  sortColumn = 'productCode';
  sortDirection: 'asc' | 'desc' = 'asc';

  readonly sortableColumns = [
    { field: 'productCode', label: 'Código' },
    { field: 'productName', label: 'Producto' },
    { field: 'unitOfMeasure', label: 'Unidad' },
    { field: 'purchasePrice', label: 'Precio compra' },
    { field: 'salePrice', label: 'Precio venta' },
    { field: 'currentStock', label: 'Stock' },
    { field: 'status', label: 'Estado' }
  ];

  newProduct: ProductCreate = {
    productName: '',
    description: '',
    categoryId: 0,
    supplierId: 0,
    unitOfMeasure: '',
    purchasePrice: 0,
    salePrice: 0,
    minimumStock: 0,
    maximumStock: 0
  };

  viewProductDetails(product: ProductResponse): void {
    this.detailTitle = "Detalles del producto";

    const category = this.categories.find(
      category => category.categoryId === product.categoryId
    );

    const supplier = this.suppliers.find(
      supplier => supplier.supplierId === product.supplierId
    );

    this.selectedProductDetails = [
      { label: "ID", value: product.productId },
      { label: "Código", value: product.productCode },
      { label: "Nombre", value: product.productName },
      { label: "Categoría", value: category?.categoryName ?? "No disponible" },
      { label: "Proveedor", value: supplier?.businessName ?? "No disponible" },
      { label: "Unidad de medida", value: product.unitOfMeasure },
      { label: "Precio de compra", value: `Q ${product.purchasePrice}` },
      { label: "Precio de venta", value: `Q ${product.salePrice}` },
      { label: "Stock actual", value: product.currentStock },
      { label: "Stock mínimo", value: product.minimumStock },
      { label: "Stock máximo", value: product.maximumStock },
      { label: "Estado", value: product.status },
      { label: "Fecha de creación", value: new DatePipe('en-US').transform(product.creationDate, "dd/MM/yyyy HH:mm") ?? "No disponible" },
      { label: "Última modificación", value: new DatePipe('en-US').transform(product.modificationDate, "dd/MM/yyyy HH:mm") ?? "No disponible" },
      { label: "Descripción", value: product.description },
    ];

    this.showDetails = true;
  }

  closeProductDetails(): void {
    this.showDetails = false;
    this.selectedProductDetails = [];
  }

  editProduct(product: ProductResponse): void {
    this.editingProductId = product.productId;
    this.showForm = true;
    this.errorMessage = '';
    this.currentStock = product.currentStock;

    this.newProduct = {
      productName: product.productName,
      description: product.description || '',
      categoryId: product.categoryId,
      supplierId: product.supplierId,
      unitOfMeasure: product.unitOfMeasure,
      purchasePrice: product.purchasePrice,
      salePrice: product.salePrice,
      minimumStock: product.minimumStock,
      maximumStock: product.maximumStock || 0
    };
  }

  constructor(private readonly productService: ProductService, private readonly categoryService: CategoryService,
    private readonly supplierService: SupplierService, private readonly roleAuthService: RoleAuthService
  ) {
  }

  canAccess(operation: string): boolean {
    return this.roleAuthService.canAccess(operation);
  }

  canManageProducts(): boolean {
    return this.canAccess('EDITAR_PRODUCTO') ||
      this.canAccess('INACTIVAR_PRODUCTO');
  }

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
    this.loadSuppliers();
  }

  loadProducts(): void {
    this.productService.getProducts({
      page: this.currentPage, size: this.pageSize, productCode: this.searchProductCode,
      productName: this.searchProductName, categoryId: this.selectedCategoryId, supplierId: this.selectedSupplierId,
      status: this.selectedStatus,
      sort: `${this.sortColumn},${this.sortDirection}`
    }).subscribe({
      next: (response) => {
        this.products = response.content;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los productos"
      }
    });
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.loadProducts();
  }

  clearFilters(): void {
    this.searchProductCode = "";
    this.searchProductName = "";
    this.selectedCategoryId = 0;
    this.selectedSupplierId = 0;
    this.selectedStatus = "";

    this.currentPage = 0;
    this.loadProducts();
  }

  loadCategories(): void {
    this.categoryService.getCategories().pipe(
      expand(response => response.last ? EMPTY : this.categoryService.getCategories(
            response.number + 1,
            response.size
          )
      ),
      reduce(
        (categories, response) => [
          ...categories,
          ...response.content.filter(category => category.status === 'ACTIVO')
        ],
        [] as CategoryResponse[]
      )
    ).subscribe({
      next: categories => {
        this.categories = categories;
      },
      error: error => {
        console.error(error);
        this.errorMessage = 'No se pudieron cargar las categorías';
      }
    });
  }

  loadSuppliers(): void {
    this.supplierService.getSuppliers().pipe(
      expand(response => response.last ? EMPTY : this.supplierService.getSuppliers(
            response.number + 1,
            response.size
          )
      ),
      reduce(
        (suppliers, response) => [
          ...suppliers,
          ...response.content.filter(supplier => supplier.status === 'ACTIVO')
        ],
        [] as SupplierResponse[]
      )
    ).subscribe({
      next: suppliers => {
        this.suppliers = suppliers;
      },
      error: error => {
        console.error(error);
        this.errorMessage = 'No se pudieron cargar los proveedores';
      }
    });
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadProducts();
    }
  }

  createProduct(): void {
    this.errorMessage = '';
    this.errorMessageForm = '';

    this.productService.createProduct(this.newProduct).subscribe({
      next: () => {
        this.showForm = false;
        this.resetForm();
        this.loadProducts();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || 'No se pudo crear el producto.';
      }
    });
  }

  updateProduct(): void {
    this.errorMessage = '';
    this.errorMessageForm = '';

    if (this.editingProductId === null) {
      return;
    }

    const product: ProductUpdate = {
      productName: this.newProduct.productName,
      description: this.newProduct.description,
      categoryId: this.newProduct.categoryId,
      supplierId: this.newProduct.supplierId,
      unitOfMeasure: this.newProduct.unitOfMeasure,
      purchasePrice: this.newProduct.purchasePrice,
      salePrice: this.newProduct.salePrice,
      minimumStock: this.newProduct.minimumStock,
      maximumStock: this.newProduct.maximumStock
    };

    this.productService.updateProduct(
      this.editingProductId,
      product
    ).subscribe({
      next: () => {
        this.showForm = false;
        this.editingProductId = null;
        this.resetForm();
        this.loadProducts();
      },
      error: (error) => {
        console.log(error);
        this.errorMessageForm = error.error?.error || "No se pudo actualizar el producto"
      }
    });
  }

  saveProduct(): void {
    this.errorMessageForm = "";

    if (!this.newProduct.productName.trim() || this.newProduct.categoryId === 0 ||
        this.newProduct.supplierId === 0 || this.newProduct.unitOfMeasure === ""
    ) {
        this.errorMessageForm = "Completa todos los campos obligatorios.";
        return;
    }

    if (this.newProduct.purchasePrice <= 0 || this.newProduct.salePrice <= 0) {
      this.errorMessageForm = "Los precios tienen que ser mayores a cero.";
      return;
    }

    if (this.newProduct.salePrice < this.newProduct.purchasePrice) {
      this.errorMessageForm = "El precio de venta no puede ser menor que el precio de compra.";
      return;
    }

    if (this.newProduct.minimumStock < 0 || this.newProduct.maximumStock < 0) {
      this.errorMessageForm = "Las cantidades de stock no pueden ser negativas.";
      return;
    }

    if (this.newProduct.maximumStock !== null && this.newProduct.maximumStock !== undefined &&
        this.newProduct.maximumStock !== 0 && this.newProduct.maximumStock <= this.newProduct.minimumStock
    ) {
      this.errorMessageForm = "El stock máximo debe ser mayor que el stock mínimo.";
      return;
    }

    if (this.editingProductId === null) {
      this.createProduct();
    } else {
      this.updateProduct();
    }
  }

  changeStatus(product: ProductResponse): void {
    this.errorMessage = "";

    const newStatus = product.status == "ACTIVO"
      ? "INACTIVO"
      : "ACTIVO";

    this.productService.changeStatus(
      product.productId,
      { status: newStatus }
    ).subscribe({
      next: () => {
        this.loadProducts();
      },
      error: (error) => {
        console.log(error);
        this.errorMessage = error.error?.error || "No se pudo cambiar el estado del producto"
      }
    });
  }

  openForm(): void {
    this.showForm = true;
    this.editingProductId = null;
    this.errorMessage = '';
    this.errorMessageForm = "";
    this.resetForm();
  }

  onFormDialogClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelForm();
    }
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingProductId = null;
    this.errorMessage = '';
    this.errorMessageForm = '';
    this.resetForm();
  }

  resetForm(): void {
    this.currentStock = 0;
    this.newProduct = {
      productName: '',
      description: '',
      categoryId: 0,
      supplierId: 0,
      unitOfMeasure: '',
      purchasePrice: 0,
      salePrice: 0,
      minimumStock: 0,
      maximumStock: 0
    };
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {

      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';

    } else {

      this.sortColumn = column;
      this.sortDirection = 'asc';

    }

    this.currentPage = 0;
    this.loadProducts();
  }
}
