import { Routes } from '@angular/router';

export const COMPRAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-compras/lista-compras.page').then((m) => m.ListaComprasPage),
  },
];
