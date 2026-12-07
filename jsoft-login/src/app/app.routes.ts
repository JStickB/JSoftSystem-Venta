import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'plantilla',
    loadChildren: () =>
      import('./features/templates/templates.routes').then((m) => m.TEMPLATES_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
