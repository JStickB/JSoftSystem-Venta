import { Routes } from '@angular/router';

export const TEMPLATES_ROUTES: Routes = [
  {
    path: ':themeId',
    loadComponent: () =>
      import('./pages/template-showcase/template-showcase.page').then(
        (m) => m.TemplateShowcasePage,
      ),
  },
];
