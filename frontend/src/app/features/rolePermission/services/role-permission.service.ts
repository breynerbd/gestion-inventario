
import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { RolePermissionResponse } from "../models/role-permission-response";
import { RolePermissionRequest } from "../models/role-permission-request";
import { PageResponse } from "../../../shared/models/page-response";

@Injectable({
    providedIn: 'root'
})
export class RolePermissionService {

    private readonly apiUrl = '/api/roles';

    constructor(private readonly http: HttpClient) { }

    getRolePermissions(roleId: number): Observable<RolePermissionResponse[]> {
        return this.http.get<RolePermissionResponse[]>(
            `${this.apiUrl}/${roleId}/permissions`
        );
    }

    assignPermissions(roleId: number, permissionIds: RolePermissionRequest): Observable<RolePermissionResponse[]> {
        return this.http.put<RolePermissionResponse[]>(
            `${this.apiUrl}/${roleId}/permissions`,
            permissionIds
        );
    }

    getRolePermissionsPage(roleId: number, page: number = 0,size: number = 12, sort: string = "permission.permissionId,asc",search: string = ""): Observable<PageResponse<RolePermissionResponse>> {
        const params = new HttpParams().set("page", page.toString()).set("size", size.toString()).set("sort", sort).set("search", search.trim());

        return this.http.get<PageResponse<RolePermissionResponse>>(
            `${this.apiUrl}/${roleId}/permissions/paged`,
            { params }
        );
    }
}
