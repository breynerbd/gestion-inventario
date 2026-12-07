import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { FormsModule } from "@angular/forms";

import { MovementCreate } from "../../models/movement-create";
import { MovementResponse } from "../../models/movement-response";
import { MovementUpdate } from "../../models/movement-update";
import { MovementService } from "../../services/movement.service";

import { ProductResponse } from "../../../products/models/product-response";
import { ProductService } from "../../../products/services/product.service";
import { UserResponse } from "../../../users/models/user-response";
import { UserService } from "../../../users/services/user.service";
import { DatePipe } from "@angular/common";
import { RoleAuthService } from "../../../../core/services/role-auth.service";
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideCircleCheck, lucidePencil, lucidePlus, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { DetailModalComponent } from "../../../../shared/components/detail-modal/detail-modal.component";
import { DetailField } from "../../../../shared/models/detail-field";
import { AuthService } from '../../../auth/services/auth.service';
import { EMPTY, expand, reduce } from 'rxjs';

@Component({
  selector: "app-movements",
  imports: [FormsModule, DatePipe, NgIconComponent, DetailModalComponent],
  templateUrl: "./movements.component.html",
  styleUrl: "./movements.component.css",
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [provideIcons({ lucideBan, lucideCircleCheck, lucidePencil, lucidePlus, lucideChevronLeft, lucideChevronRight })]
})
export class MovementsComponent implements OnInit {
  movements: MovementResponse[] = [];
  products: ProductResponse[] = [];
  users: UserResponse[] = [];
  selectedMovementDetails: DetailField[] = [];

  showDetails = false;
  detailTitle = "";
  showForm = false;
  editingMovementId: number | null = null;
  errorMessage = "";
  errorMessageForm = "";
  exportingPdf = false;

  currentPage: number = 0;
  pageSize: number = 10;
  totalPages: number = 0;
  totalElements: number = 0;

  selectedProductId: number = 0;
  selectedMovementType = "";
  startDate = "";
  endDate = "";
  selectedUserId: number = 0;
  sortColumn = 'movementId';
  sortDirection: 'asc' | 'desc' = 'asc';

  readonly sortableColumns = [
    { field: 'movementId', label: 'ID' },
    { field: 'movementType', label: 'Tipo' },
    { field: 'quantity', label: 'Cantidad' },
    { field: 'user.username', label: 'Usuario' },
    { field: 'movementDate', label: 'Fecha' },
    { field: 'status', label: 'Estado' }
  ];

  newMovement: MovementCreate = {
    movementType: "",
    productId: 0,
    quantity: 0,
    referenceDocument: "",
    reason: ""
  };

  constructor(private readonly movementService: MovementService, private readonly productService: ProductService,
    private readonly userService: UserService, private readonly roleAuthService: RoleAuthService,private readonly authService: AuthService
  ) {
  }

  ngOnInit(): void {
    this.loadMovements();
    this.loadProducts();
    this.loadUsers();
  }

  canListUsers(): boolean {
    return this.authService.hasOperation('LISTAR_USUARIOS');
  }

  canCreateMovements(): boolean {
    return this.authService.hasOperation('CREAR_MOVIMIENTO');
  }

  canEditMovements(): boolean {
    return this.authService.hasOperation('EDITAR_MOVIMIENTO');
  }

  canInactivateMovements(): boolean {
    return this.authService.hasOperation('INACTIVAR_MOVIMIENTO');
  }

  canManageMovements(): boolean {
    return this.canEditMovements() || this.canInactivateMovements();
  }

  loadMovements(): void {
    this.movementService.getMovements({
      page: this.currentPage,
        size: this.pageSize,
        productId: this.selectedProductId,
        movementType: this.selectedMovementType,
        startDate: this.startDate,
        endDate: this.endDate,
        userId: this.selectedUserId,
        sort: `${this.sortColumn},${this.sortDirection}`
    }).subscribe({
      next: (response) => {
        this.movements = response.content;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los movimientos";
      }
    });
  }

  loadProducts(): void {
    if (!this.canListProducts()) {
      this.products = [];
      this.selectedProductId = 0;
      return;
    }

    this.productService.getProducts({ page: 0, size: 100 }).pipe(
      expand(response =>
        response.last ? EMPTY : this.productService.getProducts({
            page: response.number + 1,
            size: response.size
          })
      ),
      reduce(
        (products, response) => [
          ...products,
          ...response.content.filter(product => product.status === 'ACTIVO')
        ],
        [] as ProductResponse[]
      )
    ).subscribe({
      next: products => {
        this.products = products;
      },
      error: error => {
        console.error(error);
        this.errorMessage = 'No se pudieron cargar los productos';
      }
    });
  }

  getSelectedProductStock(): number {
    const product = this.products.find(
      product => product.productId === this.newMovement.productId
    );

    return product ? product.currentStock : 0;
  }

  loadUsers(): void {
    if (!this.canListUsers()) {
      this.users = [];
      this.selectedUserId = 0;
      return;
    }

    this.userService.getUsers().subscribe({
      next: (response) => {
        this.users = response;
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los usuarios";
      }
    });
  }

  viewMovementDetails(movement: MovementResponse): void {
    this.detailTitle = "Detalles del movimiento"

    const user = this.users.find(
      user => user.userId === movement.userId
    );

    const product = this.products.find(
      product => product.productId === movement.productId
    );

    this.selectedMovementDetails = [
      { label: "ID", value: movement.movementId },
      { label: "Tipo de movimiento", value: movement.movementType },
      { label: "Producto", value: product?.productName ?? "No disponible" },
      { label: "Cantidad", value: movement.quantity },
      { label: "Documento de referencia", value: movement.referenceDocument },
      { label: "Usuario", value: user?.username ?? "No disponible" },
      { label: "Fecha", value: new DatePipe('en-US').transform(movement.movementDate, "dd/MM/yyyy HH:mm") ?? "No disponible" },
      { label: "Estado", value: movement.status },
      { label: "Última modificación", value: new DatePipe('en-US').transform(movement.modificationDate, "dd/MM/yyyy HH:mm") ?? "No disponible" },
      { label: "Motivo", value: movement.reason },
    ];

    this.showDetails = true;
  }

  closeMovementDetails(): void {
    this.showDetails = false;
    this.selectedMovementDetails = [];
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadMovements();
    }
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.loadMovements();
  }

  clearFilters(): void {
    this.selectedProductId = 0;
    this.selectedMovementType = "";
    this.startDate = "";
    this.endDate = "";
    this.selectedUserId = 0;
    this.currentPage = 0;
    this.loadMovements();
  }

  createMovement(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    this.movementService.createMovement(this.newMovement).subscribe({
      next: () => {
        this.showForm = false;
        this.resetForm();
        this.loadMovements();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo crear el movimiento";
      }
    });
  }

  editMovement(movement: MovementResponse): void {
    this.editingMovementId = movement.movementId;
    this.showForm = true;
    this.errorMessage = "";

    this.newMovement = {
      movementType: movement.movementType,
      productId: movement.productId,
      quantity: movement.quantity,
      referenceDocument: movement.referenceDocument,
      reason: movement.reason
    };
  }

  updateMovement(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    if (this.editingMovementId === null) {
      return;
    }

    const movement: MovementUpdate = {
      movementType: this.newMovement.movementType,
      productId: this.newMovement.productId,
      quantity: this.newMovement.quantity,
      referenceDocument: this.newMovement.referenceDocument,
      reason: this.newMovement.reason
    };

    this.movementService.updateMovement(
      this.editingMovementId,
      movement
    ).subscribe({
      next: () => {
        this.showForm = false;
        this.editingMovementId = null;
        this.resetForm();
        this.loadMovements();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo actualizar el movimiento";
      }
    });
  }

  saveMovement(): void {
    this.errorMessageForm = "";

    if (this.newMovement.movementType === "" || this.newMovement.productId === 0
    ) {
      this.errorMessageForm = "Selecciona el tipo de movimiento y el producto.";
      return;
    }

    if (this.newMovement.quantity === null || this.newMovement.quantity === undefined ||
      !Number.isInteger(this.newMovement.quantity) || this.newMovement.quantity < 1
    ) {
      this.errorMessageForm = "La cantidad debe ser un número entero mayor que cero.";
      return;
    }

    if ((this.newMovement.movementType === "SALIDA" ||
        this.newMovement.movementType === "AJUSTE_NEGATIVO") &&
        this.newMovement.quantity > this.getSelectedProductStock())
    {
        this.errorMessageForm = "La cantidad no puede superar el stock disponible.";
        return;
    }

    if (!this.newMovement.referenceDocument?.trim() || !this.newMovement.reason?.trim()
    ) {
      this.errorMessageForm = "El documento de referencia o motivo no pueden ser nulos."
      return;
    }

    if (this.newMovement.referenceDocument && this.newMovement.referenceDocument.length > 30
    ) {
      this.errorMessageForm = "El documento de referencia tiene un máximo de 30 caracteres.";
      return;
    }

    if (this.newMovement.reason && this.newMovement.reason.length > 250
    ) {
      this.errorMessageForm = "El motivo tiene un máximo de 250 caracteres.";
      return;
    }

    if (this.editingMovementId === null) {
      this.createMovement();
    } else {
      this.updateMovement();
    }
  }

  changeStatus(movement: MovementResponse): void {
    this.errorMessage = "";

    const newStatus = movement.status === "ACTIVO"
      ? "INACTIVO"
      : "ACTIVO";

    this.movementService.changeStatus(
      movement.movementId,
      { status: newStatus }
    ).subscribe({
      next: () => {
        this.loadMovements();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = error.error?.error || "No se pudo cambiar el estado del movimiento";
      }
    });
  }

  openForm(): void {
    this.showForm = true;
    this.editingMovementId = null;
    this.errorMessage = "";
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
    this.editingMovementId = null;
    this.errorMessage = "";
    this.errorMessageForm = "";
    this.resetForm();
  }

  resetForm(): void {
    this.newMovement = {
      movementType: "",
      productId: 0,
      quantity: 0,
      referenceDocument: "",
      reason: ""
    };
  }

  canListProducts(): boolean {
    return this.authService.hasOperation('LISTAR_PRODUCTOS');
  }

  canExportMovements(): boolean {
    return this.authService.hasOperation("LISTAR_MOVIMIENTOS");
  }

  exportPdf(): void {
    if (this.exportingPdf || !this.canExportMovements()) {
      return;
    }

    this.exportingPdf = true;
    this.errorMessage = "";

    this.movementService.exportPdf({productId: this.selectedProductId, movementType: this.selectedMovementType,
      startDate: this.startDate, endDate: this.endDate, userId: this.selectedUserId
    }).subscribe({
      next: pdf => {
        const url = URL.createObjectURL(pdf);
        const link = document.createElement("a");

        link.href = url;
        link.download = "movimientos.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.exportingPdf = false;
      },
      error: () => {
        this.errorMessage = "No se pudo exportar el PDF";
        this.exportingPdf = false;
      }
    });
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {

      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';

    } else {

      this.sortColumn = column;
      this.sortDirection = 'asc';

    }

    this.currentPage = 0;
    this.loadMovements();
  }
}
