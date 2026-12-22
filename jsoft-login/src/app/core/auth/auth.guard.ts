import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { sanitizeInternalReturnUrl } from '../security/origin-validator.util';

// Protejo las rutas privadas del ERP verificando memoria o Cookie HttpOnly activa en el backend
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  // Al recargar la página (F5) o abrir una nueva pestaña, consulto al servidor si hay Cookie HttpOnly vigente
  const hasServerSession = await authService.ensureSessionInitialized();
  if (hasServerSession) {
    return true;
  }

  const safeReturnUrl = sanitizeInternalReturnUrl(state.url);
  return router.createUrlTree(['/'], {
    queryParams: safeReturnUrl !== '/dashboard' ? { returnUrl: safeReturnUrl } : undefined,
  });
};
