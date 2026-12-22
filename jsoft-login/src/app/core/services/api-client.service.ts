import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';

// Cliente HTTP genérico compartido por todos los servicios de features (desenvuelve ApiResult<T>)
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = inject(API_BASE_URL);

  async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined && val !== '') {
          httpParams = httpParams.set(key, String(val));
        }
      }
    }
    const raw = await firstValueFrom(
      this.http.get<ApiResult<T> | T>(`${this.baseUrl}${path}`, { params: httpParams }),
    );
    return unwrapApiResult(raw);
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const raw = await firstValueFrom(
      this.http.post<ApiResult<T> | T>(`${this.baseUrl}${path}`, body),
    );
    return unwrapApiResult(raw);
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    const raw = await firstValueFrom(
      this.http.put<ApiResult<T> | T>(`${this.baseUrl}${path}`, body),
    );
    return unwrapApiResult(raw);
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    const raw = await firstValueFrom(
      this.http.patch<ApiResult<T> | T>(`${this.baseUrl}${path}`, body),
    );
    return unwrapApiResult(raw);
  }
}
