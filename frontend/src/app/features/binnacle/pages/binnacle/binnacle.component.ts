
import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe } from "@angular/common";

import { BinnacleResponse } from "../../models/binnacle-response";
import { BinnacleService } from "../../services/binnacle.service";
import { PaginationComponent } from "../../../../shared/components/pagination/pagination.component";
import { AuditLogResponse } from "../../models/audit-log-response";

@Component({
  selector: "app-binnacle",
  imports: [FormsModule, PaginationComponent, DatePipe],
  templateUrl: "./binnacle.component.html",
  styleUrl: "./binnacle.component.css",
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BinnacleComponent implements OnInit {

  logs: BinnacleResponse[] = [];

  changes: AuditLogResponse[] = [];
  changesErrorMessage = "";
  changesLoading = false;
  changesCurrentPage = 1;
  changesTotalPages = 0;

  errorMessage = "";
  searchTerm = "";
  selectedResult = "";

  currentPage = 1;
  pageSize = 3;
  totalPages = 0;
  sortColumn = 'logId';
  sortDirection: 'asc' | 'desc' = 'asc';

  readonly sortableColumns = [
    { field: 'logId', label: 'ID' },
    { field: 'username', label: 'Usuario' },
    { field: 'dateTime', label: 'Fecha y hora' },
    { field: 'result', label: 'Resultado' }
  ];

  changesSortColumn = 'auditId';
  changesSortDirection: 'asc' | 'desc' = 'desc';

  readonly changesSortableColumns = [
    { field: 'auditId', label: 'ID' },
    { field: 'user.username', label: 'Usuario' },
    { field: 'module', label: 'Módulo' },
    { field: 'recordId', label: 'Registro' },
    { field: 'action', label: 'Acción' },
    { field: 'occurredAt', label: 'Fecha y hora' }
  ];

  constructor(private readonly binnacleService: BinnacleService) { }

  ngOnInit(): void {
    this.loadLogs();
    this.loadChanges();
  }

  loadLogs(): void {
    this.binnacleService.getLogsPage(this.currentPage - 1, this.pageSize, `${this.sortColumn},${this.sortDirection}`,
      this.searchTerm, this.selectedResult ).subscribe({
      next: response => {
        this.logs = response.content;
        this.totalPages = response.totalPages;
        this.errorMessage = "";
      },
      error: error => {
        console.error(error);
        this.errorMessage = "No se pudieron cargar los registros de bitácora";
      }
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    this.currentPage = 1;
    this.loadLogs()
  }

  onResultChange(value: string): void {
    this.selectedResult = value;
    this.currentPage = 1;
    this.loadLogs()
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadLogs()
    }
  }

  loadChanges(page: number =1): void {
    this.changesLoading = true;
    this.changesErrorMessage = "";

    this.binnacleService.getChanges(page - 1, this.pageSize, `${this.changesSortColumn},${this.changesSortDirection}`).subscribe({
      next: response => {
        this.changes = response.content;
        this.changesCurrentPage = response.number + 1;
        this.changesTotalPages = response.totalPages;
        this.changesLoading = false;
      },
      error: () => {
        this.changes = [];
        this.changesErrorMessage = "No se ha podido cargar el historial de cambios";
        this.changesLoading = false;
      }
    })
  }

  changeChangesPage(page: number): void {
    if(!this.changesLoading && page >= 1 && page <= this.changesTotalPages){
      this.loadChanges(page)
    }
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {

      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';

    } else {

      this.sortColumn = column;
      this.sortDirection = 'asc';

    }

    this.currentPage = 1;
    this.loadLogs();
  }

  clearFilters(): void {
    this.searchTerm = "";
    this.selectedResult = "";
    this.currentPage = 1;
    this.loadLogs();
  }

  sortChangesBy(column: string): void {
    if (this.changesSortColumn === column) {
      this.changesSortDirection = this.changesSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.changesSortColumn = column;
      this.changesSortDirection = 'asc';
    }

    this.changesCurrentPage = 1;
    this.loadChanges(1);
  }
}
