import { Routes } from '@angular/router';

export const CONFIGURACION_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/configuracion-maestros/configuracion-maestros.page').then(
        (m) => m.ConfiguracionMaestrosPage,
      ),
  },
];
