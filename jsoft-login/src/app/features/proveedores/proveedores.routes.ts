import { Routes } from '@angular/router';

export const PROVEEDORES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-proveedores/lista-proveedores.page').then((m) => m.ListaProveedoresPage),
  },
];
