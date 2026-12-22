import { Routes } from '@angular/router';

export const OFERTAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-ofertas/lista-ofertas.page').then((m) => m.ListaOfertasPage),
  },
];
