import { HttpErrorResponse } from '@angular/common/http';

// Contrato estándar devuelto por CustomResultFilter en JSoftVentas.WebApi
export interface ApiResult<T> {
  hasSucceeded: boolean;
  value: T;
}

export interface ApiErrorPayload {
  ERRORS?: string;
  error?: string;
  message?: string;
}

// Extraigo el valor de respuestas envueltas en { hasSucceeded, value } sin romper endpoints planos
export function unwrapApiResult<T>(payload: ApiResult<T> | T): T {
  if (
    payload !== null &&
    typeof payload === 'object' &&
    'hasSucceeded' in payload &&
    'value' in payload
  ) {
    const wrapped = payload as ApiResult<T>;
    if (!wrapped.hasSucceeded) {
      const errVal = wrapped.value as unknown as ApiErrorPayload;
      throw new Error(errVal?.ERRORS || errVal?.error || 'La operación no pudo completarse.');
    }
    return wrapped.value;
  }
  return payload as T;
}

// Convierto errores HTTP en mensajes seguros para el usuario sin exponer trazas técnicas
export function extractApiError(error: unknown, fallbackMessage: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor JSoft API.';
    }
    if (error.status === 429) {
      const body = error.error as ApiResult<ApiErrorPayload> | null;
      return (
        body?.value?.ERRORS ||
        'Demasiados intentos de acceso. Espera un minuto antes de volver a intentar.'
      );
    }

    const raw = error.error;
    if (raw && typeof raw === 'object') {
      const asResult = raw as Partial<ApiResult<ApiErrorPayload>>;
      const msg =
        asResult.value?.ERRORS ||
        (raw as ApiErrorPayload).ERRORS ||
        (raw as ApiErrorPayload).error ||
        (raw as ApiErrorPayload).message;
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg.trim();
      }
    }

    if (error.status === 401) {
      return 'Credenciales inválidas o sesión expirada.';
    }
    if (error.status === 403) {
      return 'No tienes permisos para realizar esta acción.';
    }
    if (error.status === 404) {
      return 'El recurso solicitado no existe.';
    }
    return fallbackMessage;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }

  return fallbackMessage;
}
