
import { ChangeDetectorRef, Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe } from "@angular/common";
import { NgIconComponent, provideIcons } from "@ng-icons/core";
import { lucidePlus } from "@ng-icons/lucide";

import { PaginationComponent } from "../../../../shared/components/pagination/pagination.component";

import { RoleService } from "../../../roles/services/role.service";
import { PermissionService } from "../../../permissions/services/permission.service";
import { RolePermissionService } from "../../services/role-permission.service";

import { RoleResponse } from "../../../roles/models/role-response";
import { PermissionResponse } from "../../../permissions/models/permission-response";
import { RolePermissionResponse } from "../../models/role-permission-response";

@Component({
  selector: "app-role-permissions",
  standalone: true,
  imports: [FormsModule, DatePipe, NgIconComponent, PaginationComponent],
  providers: [provideIcons({ lucidePlus })],
  templateUrl: "./role-permission.component.html",
  styleUrl: "./role-permission.component.css"
})
export class RolePermissionsComponent implements OnInit {

  roles: RoleResponse[] = [];
  permissions: PermissionResponse[] = [];
  rolePermissions: RolePermissionResponse[] = [];
  tablePermissions: RolePermissionResponse[] = [];

  selectedRoleId: number | null = null;
  selectedPermissionIds: number[] = [];

  searchTerm = "";

  currentPage = 1;
  pageSize = 12;
  totalPages = 0;

  sortColumn = 'permission.permissionId';
  sortDirection: 'asc' | 'desc' = 'asc';

  readonly sortableColumns = [
    { field: 'permission.permissionId', label: 'ID' },
    { field: 'permission.permissionCode', label: 'Código' },
    { field: 'permission.permissionName', label: 'Nombre' },
    { field: 'permission.module', label: 'Módulo' },
    { field: 'permission.description', label: 'Descripción' },
    { field: 'assignmentDate', label: 'Fecha de Asignación' },
    { field: 'permission.status', label: 'Estado' }
  ];

  showForm = false;
  loading = false;

  errorMessage = "";

  availableSearch = '';
  assignedSearch = '';


  constructor(private readonly roleService: RoleService, private readonly permissionService: PermissionService,
    private readonly rolePermissionService: RolePermissionService, private readonly changeDetectorRef: ChangeDetectorRef
  ) {

  }

  ngOnInit(): void {
    this.loadRoles();
    this.loadPermissions();
  }

  loadRoles(): void {
    this.roleService.getRoles().subscribe({
      next: (response) => {
        this.roles = response;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = "Error al cargar los roles.";
        this.changeDetectorRef.detectChanges();
      }
    });
  }

  loadPermissions(): void {
    this.permissionService.getPermissions().subscribe({
      next: (response) => {
        this.permissions = response;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = "Error al cargar los permisos.";
        this.changeDetectorRef.detectChanges();
      }
    });
  }

  loadRolePermissions(): void {
    if (this.selectedRoleId === null) {
      this.rolePermissions = [];
      this.changeDetectorRef.detectChanges();
      return;
    }

    this.loading = true;
    this.errorMessage = "";

    this.rolePermissionService.getRolePermissions(this.selectedRoleId).subscribe({
      next: (response) => {
        this.rolePermissions = response;
        this.loading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = "Error al cargar los permisos del rol.";
        this.loading = false;
        this.changeDetectorRef.detectChanges();
      }
    });
  }

  onRoleChange(): void {
    this.currentPage = 1;
    this.tablePermissions = [];
    this.totalPages = 0;
    this.loadRolePermissions();
    this.loadRolePermissionsPage();
  }

  openForm(): void {
    if (this.selectedRoleId === null) {
      this.errorMessage = "Selecciona un rol antes de asignar permisos.";
      return;
    }

    this.selectedPermissionIds = this.rolePermissions.map(
      permission => permission.permissionId
    );

    this.errorMessage = "";
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.selectedPermissionIds = [];
  }

  togglePermission(permissionId: number): void {
    if (this.selectedPermissionIds.includes(permissionId)) {
      this.selectedPermissionIds = this.selectedPermissionIds.filter(
        id => id !== permissionId
      );
    } else {
      this.selectedPermissionIds.push(permissionId);
    }
  }

  isPermissionSelected(permissionId: number): boolean {
    return this.selectedPermissionIds.includes(permissionId);
  }

  get assignedPermissions(): PermissionResponse[] {
    return this.permissions.filter(permission =>
      this.isPermissionSelected(permission.permissionId)
    );
  }

  get availablePermissions(): PermissionResponse[] {
    return this.permissions.filter(permission =>
      permission.status === "ACTIVO" &&
      !this.isPermissionSelected(permission.permissionId)
    );
  }

  get visibleAvailablePermissions(): PermissionResponse[] {
    return  this.filterPermissions(this.availablePermissions, this.availableSearch)
  }

  get visibleAssignedPermissions(): PermissionResponse[] {
    return this.filterPermissions(this.assignedPermissions, this.assignedSearch);
  }

  get availablePermissionsByModule() : Map<string, PermissionResponse[]> {

    const groups = new Map<string, PermissionResponse[]>();

    for(const permission of this.visibleAvailablePermissions) {
      const group = groups.get(permission.module) ?? [];
      group.push(permission);
      groups.set(permission.module, group);
    }

    return groups;
  }

  get assignedPermissionsByModule() : Map<string, PermissionResponse[]> {

    const groups = new Map<string, PermissionResponse[]>();

    for(const permission of this.visibleAssignedPermissions) {
      const group = groups.get(permission.module) ?? [];
      group.push(permission);
      groups.set(permission.module, group);
    }

    return groups;
  }

  savePermissions(): void {
    if (this.selectedRoleId === null) {
      return;
    }

    this.loading = true;
    this.errorMessage = "";

    this.rolePermissionService.assignPermissions(
      this.selectedRoleId,
      {
        permissionIds: this.selectedPermissionIds
      }
    ).subscribe({
      next: (response) => {
        this.rolePermissions = response;
        this.loading = false;
        this.showForm = false;
        this.currentPage = 1;
        this.loadRolePermissionsPage();
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.errorMessage = error.error?.message || "Error al asignar los permisos al rol.";
        this.loading = false;
        this.changeDetectorRef.detectChanges();
      }
    });
  }


  private filterPermissions(permissions: PermissionResponse[], search: string) : PermissionResponse[] {

    const query = search.trim().toLowerCase();

    return permissions.filter(permissions =>
      permissions.permissionId.toString().includes(query) ||
      permissions.permissionCode.toLowerCase().includes(query)
    )
  }

  moveVisiblePermissions(permissions : PermissionResponse[]) : void {
    permissions.forEach(permission => {
      this.togglePermission(permission.permissionId);
    })
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.loadRolePermissionsPage();
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadRolePermissionsPage();
    }
  }

  get selectedRole(): RoleResponse | undefined {
    return this.roles.find(role => role.roleId === this.selectedRoleId);
  }

  get canAssignPermissions(): boolean {
    return this.selectedRole?.status === "ACTIVO";
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    this.currentPage = 1;
    this.loadRolePermissionsPage();
  }

  loadRolePermissionsPage(): void {
    if (this.selectedRoleId === null) {
      this.tablePermissions = [];
      this.totalPages = 0;
      this.changeDetectorRef.detectChanges();
      return;
    }

    this.loading = true;
    this.errorMessage = "";

    this.rolePermissionService.getRolePermissionsPage(this.selectedRoleId, this.currentPage - 1,
      this.pageSize, `${this.sortColumn},${this.sortDirection}`,this.searchTerm).subscribe({

      next: (response) => {
        this.tablePermissions = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = "Error al cargar los permisos paginados del rol.";
        this.loading = false;
        this.changeDetectorRef.detectChanges();
      }

    });
  }
}
