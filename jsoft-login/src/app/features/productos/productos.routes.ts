import { Routes } from '@angular/router';

export const PRODUCTOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-productos/lista-productos.page').then((m) => m.ListaProductosPage),
  },
  {
    path: 'nuevo',
    loadComponent: () =>
      import('./pages/formulario-producto/formulario-producto.page').then(
        (m) => m.FormularioProductoPage,
      ),
  },
  {
    path: 'editar/:id',
    loadComponent: () =>
      import('./pages/formulario-producto/formulario-producto.page').then(
        (m) => m.FormularioProductoPage,
      ),
  },
];
