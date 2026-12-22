import { Routes } from '@angular/router';

export const USUARIOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lista-usuarios/lista-usuarios.page').then((m) => m.ListaUsuariosPage),
  },
  {
    path: 'nuevo',
    loadComponent: () =>
      import('./pages/formulario-usuario/formulario-usuario.page').then(
        (m) => m.FormularioUsuarioPage,
      ),
  },
  {
    path: 'editar/:id',
    loadComponent: () =>
      import('./pages/formulario-usuario/formulario-usuario.page').then(
        (m) => m.FormularioUsuarioPage,
      ),
  },
];
