import { Routes } from '@angular/router';

export const VENTAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-comprobantes/lista-comprobantes.page').then((m) => m.ListaComprobantesPage),
  },
  {
    path: 'nueva-venta',
    loadComponent: () =>
      import('./pages/nueva-venta/nueva-venta.page').then((m) => m.NuevaVentaPage),
  },
];
