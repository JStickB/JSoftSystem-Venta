import { Routes } from '@angular/router';

export const PROVEEDORES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-proveedores/lista-proveedores.page').then((m) => m.ListaProveedoresPage),
  },
  {
    path: 'nuevo',
    loadComponent: () =>
      import('./pages/formulario-proveedor/formulario-proveedor.page').then(
        (m) => m.FormularioProveedorPage,
      ),
  },
  {
    path: 'editar/:id',
    loadComponent: () =>
      import('./pages/formulario-proveedor/formulario-proveedor.page').then(
        (m) => m.FormularioProveedorPage,
      ),
  },
];
