import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_BASE_URL } from '../config/api.config';
import { isSameOriginUrl } from '../security/origin-validator.util';

// Envío credenciales de Cookie HttpOnly (withCredentials: true) únicamente al origen exacto de nuestra API
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const apiBaseUrl = inject(API_BASE_URL);

  const isTrustedApiRequest = Boolean(apiBaseUrl) && isSameOriginUrl(req.url, apiBaseUrl);
  const isLoginRequest = req.url.endsWith('/api/autenticacion/login');
  const isLogoutRequest = req.url.endsWith('/api/autenticacion/logout');
  const isProfileCheckRequest = req.url.endsWith('/api/autenticacion/perfil');

  let outboundReq = req;
  if (isTrustedApiRequest) {
    // Activo withCredentials para que el navegador envíe y reciba automáticamente la Cookie HttpOnly
    // y agrego X-Requested-With como defensa adicional contra CSRF en peticiones cross-origin
    outboundReq = req.clone({
      withCredentials: true,
      setHeaders: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });

    // Migrado a Cookies HttpOnly: antes se leía el token de sessionStorage y se adjuntaba en Authorization: Bearer
    // if (!isLoginRequest) {
    //   const token = authService.getAccessToken();
    //   if (token) {
    //     outboundReq = req.clone({
    //       setHeaders: { Authorization: `Bearer ${token}` },
    //     });
    //   }
    // }
  }

  return next(outboundReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isTrustedApiRequest &&
        !isLoginRequest &&
        !isLogoutRequest &&
        !isProfileCheckRequest &&
        authService.isAuthenticated()
      ) {
        // Si la Cookie HttpOnly venció o fue revocada en el servidor, limpio la sesión y redirijo al login
        void authService.signOut(false);
        void router.navigate(['/'], { queryParams: { expired: '1' } });
      }
      return throwError(() => error);
    }),
  );
};
