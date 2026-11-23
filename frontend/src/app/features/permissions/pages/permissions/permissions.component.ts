import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { FormsModule } from "@angular/forms";

import { PermissionResponse } from "../../models/permission-response";
import { PermissionCreate } from "../../models/permission-create";
import { PermissionUpdate } from "../../models/permission-update";
import { PermissionService } from "../../services/permission.service";
import { PaginationComponent } from "../../../../shared/components/pagination/pagination.component";
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideCircleCheck, lucidePencil, lucidePlus } from '@ng-icons/lucide';
import { DatePipe } from "@angular/common";

@Component({
  selector: "app-permissions",
  imports: [FormsModule, PaginationComponent, NgIconComponent, DatePipe],
  templateUrl: "./permissions.component.html",
  styleUrl: "./permissions.component.css",
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [provideIcons({ lucideBan, lucideCircleCheck, lucidePencil, lucidePlus })]
})
export class PermissionsComponent implements OnInit {

  permissions: PermissionResponse[] = [];

  showForm = false;
  editingPermissionId: number | null = null;
  errorMessage = "";
  errorMessageForm = "";
  searchTerm = "";

  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  sortColumn = 'permissionId';
  sortDirection: 'asc' | 'desc' = 'asc';

  readonly sortableColumns = [
    { field: 'permissionId', label: 'ID' },
    { field: 'permissionCode', label: 'Código' },
    { field: 'permissionName', label: 'Nombre' },
    { field: 'module', label: 'Módulo' },
    { field: 'description', label: 'Descripción' },
    { field: 'creationDate', label: 'Fecha Creación' },
    { field: 'modificationDate', label: 'Última Modificación' },
    { field: 'status', label: 'Estado' }
  ];

  newPermission: PermissionCreate = {
    permissionCode: "",
    permissionName: "",
    module: "",
    description: ""
  };

  constructor(private readonly permissionService: PermissionService) { }

  ngOnInit(): void {
    this.loadPermissions();
  }

  loadPermissions(): void {
    this.permissionService.getPermissionsPage(this.currentPage - 1,this.pageSize, `${this.sortColumn},${this.sortDirection}`,this.searchTerm
    ).subscribe({
      next: (response) => {
        this.permissions = response.content;
        this.totalPages = response.totalPages;
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los permisos";
      }
    });
  }

  onSearchChange(value: string) : void {
    this.searchTerm = value;
    this.currentPage = 1;
    this.loadPermissions();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadPermissions();
    }
  }

  createPermission(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    this.permissionService.createPermission(this.newPermission).subscribe({
      next: () => {
        this.showForm = false;
        this.resetForm();
        this.loadPermissions();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo crear el permiso";
      }
    });
  }

  editPermission(permission: PermissionResponse): void {
    this.editingPermissionId = permission.permissionId;
    this.showForm = true;
    this.errorMessage = "";

    this.newPermission = {
      permissionCode: permission.permissionCode,
      permissionName: permission.permissionName,
      module: permission.module,
      description: permission.description
    };
  }

  updatePermission(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    if (this.editingPermissionId === null) {
      return;
    }

    const permission: PermissionUpdate = {
      permissionName: this.newPermission.permissionName,
      module: this.newPermission.module,
      description: this.newPermission.description
    };

    this.permissionService.updatePermission(
      this.editingPermissionId,
      permission
    ).subscribe({
      next: () => {
        this.showForm = false;
        this.editingPermissionId = null;
        this.resetForm();
        this.loadPermissions();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo actualizar el permiso";
      }
    });
  }

  savePermission(): void {
    this.errorMessageForm = "";

    if (!this.newPermission.permissionName.trim()) {
      this.errorMessageForm = "El nombre del permiso es obligatorio.";
      return;
    }

    if (this.editingPermissionId === null) {
      if (!this.newPermission.permissionCode?.trim()) {
        this.errorMessageForm = "El código del permiso es obligatorio.";
        return;
      }

      if (!this.newPermission.module) {
        this.errorMessageForm = "Debes seleccionar un módulo.";
        return;
      }

      this.createPermission();
    } else {
      if (!this.newPermission.module) {
        this.errorMessageForm = "Debes seleccionar un módulo.";
        return;
      }

      this.updatePermission();
    }
  }


  changeStatus(permission: PermissionResponse): void {
    this.errorMessage = "";

    const newStatus = permission.status === "ACTIVO"
      ? "INACTIVO"
      : "ACTIVO";

    this.permissionService.changeStatus(
      permission.permissionId,
      { status: newStatus }
    ).subscribe({
      next: () => {
        this.loadPermissions();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = error.error?.error || "No se pudo cambiar el estado del permiso";
      }
    });
  }

  openForm(): void {
    this.showForm = true;
    this.editingPermissionId = null;
    this.errorMessage = "";
    this.errorMessageForm = "";
    this.resetForm();
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingPermissionId = null;
    this.resetForm();
  }

  resetForm(): void {
    this.newPermission = {
      permissionCode: "",
      permissionName: "",
      module: "",
      description: ""
    };
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {

      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';

    } else {

      this.sortColumn = column;
      this.sortDirection = 'asc';

    }

    this.currentPage = 1;
    this.loadPermissions();
  }
}
