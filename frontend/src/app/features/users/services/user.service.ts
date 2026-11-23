import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { UserResponse } from "../models/user-response";
import { UserCreate } from "../models/user-create";
import { UserUpdate } from "../models/user-update";
import { UserStatus } from "../models/user-status";
import { PageResponse } from "../../../shared/models/page-response";

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private readonly apiUrl = '/api/users';

    constructor(private readonly http: HttpClient){
    }

    getUsers(): Observable<UserResponse[]>{
        return this.http.get<UserResponse[]>(this.apiUrl);
    }

    getUserId(userId: number): Observable<UserResponse> {
        return this.http.get<UserResponse>(
            `${this.apiUrl}/${userId}`
        );
    }

    createUser(user: UserCreate): Observable<UserResponse> {
        return this.http.post<UserResponse>(
            this.apiUrl,
            user
        );
    }

    updateUser(userId: number, user: UserUpdate): Observable<UserResponse> {
        return this.http.put<UserResponse>(
            `${this.apiUrl}/${userId}`,
            user
        );
    }

    changeStatus(userId: number, status: UserStatus): Observable<UserResponse> {
        return this.http.patch<UserResponse>(
            `${this.apiUrl}/${userId}/status`,
            status
        );
    }

  getUsersPage(page: number = 0, size: number = 10, sort: string = "userId,asc", search: string = "" )
    : Observable<PageResponse<UserResponse>> {
    const params = new HttpParams()
      .set("page", page.toString())
      .set("size", size.toString())
      .set("sort", sort)
      .set("search", search.trim());

    return this.http.get<PageResponse<UserResponse>>(
      `${this.apiUrl}/paged`,
      { params }
    );
  }
}
