import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'plantilla/:themeId',
    loadComponent: () =>
      import('./pages/template-showcase/template-showcase').then((m) => m.TemplateShowcasePage),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
