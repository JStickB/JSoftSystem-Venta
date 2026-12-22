import { Routes } from '@angular/router';

export const COBRANZAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-cobranzas/lista-cobranzas.page').then((m) => m.ListaCobranzasPage),
  },
];
