import { HttpClient, HttpParams } from "@angular/common/http";import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { PermissionResponse } from "../models/permission-response";
import { PermissionCreate } from "../models/permission-create";
import { PermissionStatus } from "../models/permission-status";
import { PageResponse } from "../../../shared/models/page-response";

@Injectable({
    providedIn: 'root'
})
export class PermissionService {
    private readonly apiUrl = '/api/permissions';

    constructor(private readonly http: HttpClient){
    }

    getPermissions(): Observable<PermissionResponse[]> {
        return this.http.get<PermissionResponse[]>(this.apiUrl);
    }

    getPermissionId(permissionId: number): Observable<PermissionResponse> {
        return this.http.get<PermissionResponse>(
            `${this.apiUrl}/${permissionId}`
        );
    }

    createPermission(permission: PermissionCreate): Observable<PermissionResponse> {
        return this.http.post<PermissionResponse>(
            this.apiUrl,
            permission
        );
    }

    updatePermission(permissionId: number, permission: PermissionCreate): Observable<PermissionResponse> {
        return this.http.put<PermissionResponse>(
            `${this.apiUrl}/${permissionId}`,
            permission
        );
    }

    changeStatus(permissionId: number, status: PermissionStatus): Observable<PermissionResponse> {
        return this.http.patch<PermissionResponse>(
            `${this.apiUrl}/${permissionId}/status`,
            status
        );
    }

    getPermissionsPage(page: number = 0, size: number = 10, sort: string = "permissionId,asc", search: string = ""): Observable<PageResponse<PermissionResponse>> {
        const params = new HttpParams().set("page", page.toString()).set("size", size.toString())
          .set("sort", sort).set("search", search.trim());

        return this.http.get<PageResponse<PermissionResponse>>(
          `${this.apiUrl}/paged`,
          { params }
        );
    }
}
