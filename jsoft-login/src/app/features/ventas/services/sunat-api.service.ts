import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { isSameOriginUrl } from '../../../core/security/origin-validator.util';

// Servicio liviano del módulo Ventas para comprobar si la API SUNAT está en línea y descargar XML/CDR protegidos
@Injectable({ providedIn: 'root' })
export class SunatApiService {
  private readonly http = inject(HttpClient);
  readonly apiBaseUrl = inject(API_BASE_URL);
  readonly apiOnline = signal(false);

  constructor() {
    if (this.apiBaseUrl) {
      void this.verificarEstadoApi();
    }
  }

  // Consulto /api/sunat/health para mostrar en pantalla si el motor SUNAT del backend está conectado
  async verificarEstadoApi(): Promise<boolean> {
    if (!this.apiBaseUrl) {
      this.apiOnline.set(false);
      return false;
    }

    try {
      await firstValueFrom(
        this.http.get(`${this.apiBaseUrl}/api/sunat/health`).pipe(timeout(2500)),
      );
      this.apiOnline.set(true);
      return true;
    } catch {
      this.apiOnline.set(false);
      return false;
    }
  }

  // Descargo un XML o CDR protegido desde nuestra API enviando la Cookie HttpOnly mediante HttpClient (Blob seguro)
  async descargarArchivoProtegido(urlCompleta: string, nombreArchivo: string): Promise<boolean> {
    if (!this.apiBaseUrl || !isSameOriginUrl(urlCompleta, this.apiBaseUrl)) {
      return false;
    }

    try {
      const blob = await firstValueFrom(
        this.http.get(urlCompleta, { responseType: 'blob' }).pipe(timeout(10000)),
      );
      const objectUrl = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = objectUrl;
      enlace.download = nombreArchivo;
      enlace.click();
      URL.revokeObjectURL(objectUrl);
      return true;
    } catch {
      return false;
    }
  }
}
