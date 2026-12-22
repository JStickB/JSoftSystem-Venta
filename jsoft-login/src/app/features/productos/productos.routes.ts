import { Routes } from '@angular/router';

export const PRODUCTOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-productos/lista-productos.page').then((m) => m.ListaProductosPage),
  },
];
