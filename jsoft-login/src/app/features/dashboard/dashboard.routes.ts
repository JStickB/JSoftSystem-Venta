import { Routes } from '@angular/router';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/resumen-comercial/resumen-comercial.page').then((m) => m.ResumenComercialPage),
  },
  {
    path: 'nueva-venta',
    redirectTo: '/ventas/nueva-venta',
    pathMatch: 'full',
  },
];
