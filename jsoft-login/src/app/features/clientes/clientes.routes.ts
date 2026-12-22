import { Routes } from '@angular/router';

export const CLIENTES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-clientes/lista-clientes.page').then((m) => m.ListaClientesPage),
  },
];
