import { Routes } from '@angular/router';

export const INVENTARIO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/control-inventario/control-inventario.page').then((m) => m.ControlInventarioPage),
  },
];
