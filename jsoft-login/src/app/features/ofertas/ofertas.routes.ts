import { Routes } from '@angular/router';

export const OFERTAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-ofertas/lista-ofertas.page').then((m) => m.ListaOfertasPage),
  },
  {
    path: 'nuevo',
    loadComponent: () =>
      import('./pages/formulario-oferta/formulario-oferta.page').then((m) => m.FormularioOfertaPage),
  },
  {
    path: 'editar/:id',
    loadComponent: () =>
      import('./pages/formulario-oferta/formulario-oferta.page').then((m) => m.FormularioOfertaPage),
  },
];
