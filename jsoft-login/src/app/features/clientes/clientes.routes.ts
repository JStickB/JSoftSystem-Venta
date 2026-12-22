import { Routes } from '@angular/router';

export const CLIENTES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-clientes/lista-clientes.page').then((m) => m.ListaClientesPage),
  },
  {
    path: 'nuevo',
    loadComponent: () =>
      import('./pages/formulario-cliente/formulario-cliente.page').then(
        (m) => m.FormularioClientePage,
      ),
  },
  {
    path: 'editar/:id',
    loadComponent: () =>
      import('./pages/formulario-cliente/formulario-cliente.page').then(
        (m) => m.FormularioClientePage,
      ),
  },
];
