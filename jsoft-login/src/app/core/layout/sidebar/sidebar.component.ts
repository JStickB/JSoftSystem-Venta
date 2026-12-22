import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface NavItem {
  id: string;
  route: string;
  label: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

// Menú lateral modular del ERP (agrupado en 5 categorías y 11 accesos)
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink],
  templateUrl: './sidebar.component.html',
  host: { class: 'contents' },
})
export class SidebarComponent {
  readonly currentUrl = input.required<string>();
  readonly mobileOpen = input.required<boolean>();
  readonly desktopOpen = input.required<boolean>();
  readonly operatorEmail = input.required<string>();
  readonly isSyncing = input<boolean>(false);

  readonly cerrarMovil = output<void>();
  readonly sincronizar = output<void>();
  readonly cerrarSesion = output<void>();

  protected readonly navGroups: readonly NavGroup[] = [
    {
      id: 'main',
      label: 'Principal',
      items: [{ id: 'overview', route: '/dashboard', label: 'Resumen comercial' }],
    },
    {
      id: 'sales',
      label: 'Ventas y caja',
      items: [
        { id: 'invoices', route: '/ventas', label: 'Comprobantes y caja' },
        { id: 'collections', route: '/cobranzas', label: 'Cobranzas y cuotas' },
      ],
    },
    {
      id: 'warehouse',
      label: 'Almacén y compras',
      items: [
        { id: 'products', route: '/productos', label: 'Productos' },
        { id: 'inventory', route: '/inventario', label: 'Inventario y kardex' },
        { id: 'suppliers', route: '/proveedores', label: 'Proveedores' },
        { id: 'purchases', route: '/compras', label: 'Compras' },
      ],
    },
    {
      id: 'commercial',
      label: 'Gestión comercial',
      items: [
        { id: 'customers', route: '/clientes', label: 'Clientes' },
        { id: 'offers', route: '/ofertas', label: 'Ofertas y descuentos' },
      ],
    },
    {
      id: 'system',
      label: 'Configuración y sistema',
      items: [
        { id: 'users', route: '/usuarios', label: 'Usuarios y perfiles' },
        { id: 'settings', route: '/configuracion', label: 'Locales y catálogos' },
      ],
    },
  ];

  // Determino si el enlace del menú corresponde a la ruta actual (incluyendo subrutas /nuevo y /editar)
  protected esRutaActiva(route: string): boolean {
    const url = this.currentUrl();
    return url === route || url.startsWith(`${route}/`);
  }
}
