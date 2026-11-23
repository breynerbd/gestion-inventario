import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { RoleResponse } from "../models/role-response";
import { RoleCreate } from "../models/role-create";
import { RoleUpdate } from "../models/role-update";
import { RoleStatus } from "../models/role-status";
import { PageResponse } from "../../../shared/models/page-response";

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    private readonly apiUrl = '/api/roles';

    constructor(private readonly http: HttpClient){
    }

    getRoles(): Observable<RoleResponse[]> {
        return this.http.get<RoleResponse[]>(this.apiUrl);
    }

    getRoleId(roleId: number): Observable<RoleResponse> {
        return this.http.get<RoleResponse>(
            `${this.apiUrl}/${roleId}`
        );
    }

    createRole(role: RoleCreate): Observable<RoleResponse> {
        return this.http.post<RoleResponse>(
            this.apiUrl,
            role
        );
    }

    updateRole(roleId: number, role: RoleUpdate): Observable<RoleResponse> {
        return this.http.put<RoleResponse>(
            `${this.apiUrl}/${roleId}`,
            role
        );
    }

    changeStatus(roleId: number, status: RoleStatus): Observable<RoleResponse> {
        return this.http.patch<RoleResponse>(
            `${this.apiUrl}/${roleId}/status`,
            status
        );
    }
    getRolesPage(page: number = 0, size: number = 10, sort: string = "roleId,asc"): Observable<PageResponse<RoleResponse>> {
        const params = new HttpParams().set("page", page.toString()).set("size", size.toString()).set("sort", sort);

        return this.http.get<PageResponse<RoleResponse>>(
            `${this.apiUrl}/paged`,
            { params }
        );
    }
}
