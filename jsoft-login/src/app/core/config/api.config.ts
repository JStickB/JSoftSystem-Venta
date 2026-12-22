import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

// Valido que la URL base de la API sea segura (HTTPS en producción o HTTP solo en localhost/127.0.0.1)
export function isAllowedApiBaseUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:') {
      return parsed.origin !== 'null';
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Resuelvo la URL del backend desde environment.ts (con soporte opcional a <meta name="jsoft-api-base">)
export function resolveApiBaseUrl(): string {
  if (typeof document !== 'undefined') {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="jsoft-api-base"]');
    const configured = meta?.content?.trim();
    if (configured && isAllowedApiBaseUrl(configured)) {
      return configured.replace(/\/+$/, '');
    }
  }

  const fromEnv = environment.apiBaseUrl.trim();
  if (fromEnv && isAllowedApiBaseUrl(fromEnv)) {
    return fromEnv.replace(/\/+$/, '');
  }

  return '';
}

export const API_BASE_URL = new InjectionToken<string>('JSOFT_API_BASE_URL', {
  providedIn: 'root',
  factory: resolveApiBaseUrl,
});
