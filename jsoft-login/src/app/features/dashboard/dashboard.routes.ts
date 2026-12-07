import { Routes } from '@angular/router';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sales-dashboard/sales-dashboard.page').then((m) => m.SalesDashboardPage),
  },
];
