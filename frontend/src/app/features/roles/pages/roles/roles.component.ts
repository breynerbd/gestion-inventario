import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RoleResponse } from '../../models/role-response';
import { RoleCreate } from '../../models/role-create';
import { RoleService } from '../../services/role.service';
import { RoleUpdate } from '../../models/role-update';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideCircleCheck, lucidePencil, lucidePlus } from '@ng-icons/lucide';
import { AuthService } from '../../../auth/services/auth.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-roles',
  imports: [FormsModule, PaginationComponent, NgIconComponent, DatePipe],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [provideIcons({ lucideBan, lucideCircleCheck, lucidePencil, lucidePlus })]
})
export class RolesComponent implements OnInit {

  roles: RoleResponse[] = [];

  showForm = false;
  editingRoleId: number | null = null;
  errorMessage = "";
  errorMessageForm = "";

  currentPage = 1;
  pageSize = 10;

  sortColumn = 'roleId';
  sortDirection: 'asc' | 'desc' = 'asc';
  totalPages = 0;

  readonly sortableColumns = [
    { field: 'roleId', label: 'ID' },
    { field: 'roleName', label: 'Nombre del Rol' },
    { field: 'description', label: 'Descripción' },
    { field: 'creationDate', label: 'Fecha Creación' },
    { field: 'modificationDate', label: 'Última Modificación' },
    { field: 'status', label: 'Estado' }
  ];

  newRole: RoleCreate = {
    roleName: "",
    description: ""
  };

  constructor(private readonly roleService: RoleService,
              private readonly authService: AuthService) {
  }

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.roleService.getRolesPage(
      this.currentPage - 1,
      this.pageSize,
      `${this.sortColumn},${this.sortDirection}`
    ).subscribe({
      next: (response) => {
        this.roles = response.content;
        this.totalPages = response.totalPages;
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los roles";
      }
    });
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadRoles();
    }
  }

  createRole(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    this.roleService.createRole(this.newRole).subscribe({
      next: () => {
        this.showForm = false;
        this.resetForm();
        this.loadRoles();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo crear el rol";
      }
    });
  }

  editRole(role: RoleResponse): void {
    this.editingRoleId = role.roleId;
    this.showForm = true;
    this.errorMessage = "";

    this.newRole = {
      roleName: role.roleName,
      description: role.description
    };
  }

  updateRole(): void {
    this.errorMessage = "";
    this.errorMessageForm = "";

    if (this.editingRoleId === null) {
      return;
    }

    const role: RoleUpdate = {
      roleName: this.newRole.roleName,
      description: this.newRole.description
    };

    this.roleService.updateRole(
      this.editingRoleId,
      role
    ).subscribe({
      next: () => {
        this.showForm = false;
        this.editingRoleId = null;
        this.resetForm();
        this.loadRoles();
      },
      error: (error) => {
        console.error(error);
        this.errorMessageForm = error.error?.error || "No se pudo actualizar el rol";
      }
    });
  }

  saveRole(): void {
    this.errorMessageForm = "";

    if (!this.newRole.roleName.trim()) {
      this.errorMessageForm = "El nombre del rol es obligatorio.";
      return;
    }

    if (this.editingRoleId === null) {
      this.createRole();
    } else {
      this.updateRole();
    }
  }

  changeStatus(role: RoleResponse): void {
    this.errorMessage = "";

    const newStatus = role.status === "ACTIVO"
      ? "INACTIVO"
      : "ACTIVO";

    this.roleService.changeStatus(
      role.roleId,
      { status: newStatus }
    ).subscribe({
      next: () => {
        this.errorMessage = "";
        this.loadRoles();
      },
      error: (error) => {
        console.error(error);

        const message = error.error?.error;

        if (message?.includes("usuarios asociados")) {
          this.errorMessage = message;
        } else {
          this.errorMessage = message || "No se pudo cambiar el estado del rol";
        }
      }
    });
  }

  openForm(): void {
    this.showForm = true;
    this.editingRoleId = null;
    this.errorMessage = "";
    this.errorMessageForm = "";
    this.resetForm();
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingRoleId = null;
    this.errorMessage = "";
    this.errorMessageForm = "";
    this.resetForm();
  }

  resetForm(): void {
    this.newRole = {
      roleName: "",
      description: ""
    };
  }

  canAccess(operation: string): boolean {
    return this.authService.hasOperation(operation);
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {

      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {

      this.sortColumn = column;
      this.sortDirection = 'asc';

    }

    this.currentPage = 1;
    this.loadRoles();
  }
}
