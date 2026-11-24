
import { Injectable } from "@angular/core";
import {HttpClient, HttpParams} from "@angular/common/http";
import { Observable } from "rxjs";
import { AuditLogResponse } from "../models/audit-log-response";
import { PageResponse } from "../../../shared/models/page-response";

import { BinnacleResponse } from "../models/binnacle-response";

@Injectable({
    providedIn: "root"
})
export class BinnacleService {

    private readonly apiUrl = "/api/binnacle";

    constructor(private readonly http: HttpClient) { }

    getLogs(): Observable<BinnacleResponse[]> {
        return this.http.get<BinnacleResponse[]>(this.apiUrl);
    }

    getChanges (page: number = 0, size: number = 12) : Observable<PageResponse<AuditLogResponse>> {
        return this.http.get<PageResponse<AuditLogResponse>>(
            `${this.apiUrl}/changes`,
            {
              params: {
                page, size, sort: "auditId,desc"
              }

            }
        )
    }

    getLogsPage(page: number = 0, size: number = 3, sort: string = "logId,asc", search: string = "", result: string = ""
    ): Observable<PageResponse<BinnacleResponse>> {

        let params = new HttpParams().set("page", page.toString()).set("size", size.toString()).set("sort", sort).set("search", search.trim());

        if (result !== "") {
            params = params.set("result", result);
        }

        return this.http.get<PageResponse<BinnacleResponse>>(`${this.apiUrl}/paged`, { params });
    }
}
