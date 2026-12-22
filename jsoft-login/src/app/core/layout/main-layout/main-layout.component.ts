import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { CobranzasService } from '../../../features/cobranzas/services/cobranzas.service';
import { ProductosService } from '../../../features/productos/services/productos.service';
import { AuthService } from '../../auth/auth.service';
import { AppContextService } from '../../services/app-context.service';
import { NotificacionService } from '../../services/notificacion.service';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

interface HeaderMeta {
  title: string;
  subtitle: string;
}

// Shell principal del ERP: coordina Sidebar, Header, <router-outlet>, perfil y toasts globales
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  protected readonly appContext = inject(AppContextService);
  protected readonly authService = inject(AuthService);
  protected readonly notificacion = inject(NotificacionService);
  private readonly productosService = inject(ProductosService);
  private readonly cobranzasService = inject(CobranzasService);
  private readonly router = inject(Router);
  private readonly pageTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  private readonly profileDialogRef = viewChild<ElementRef<HTMLDialogElement>>('profileDialog');

  protected readonly currentUrl = signal(this.router.url || '/dashboard');
  protected readonly mobileNavOpen = signal(false);
  protected readonly desktopSidebarOpen = signal(true);
  protected readonly isSyncing = signal(false);
  protected readonly liveAnnouncement = signal('');

  protected readonly currentOperatorEmail = computed(
    () => this.authService.currentUserEmail() ?? 'admin@jsoft.pe',
  );

  protected readonly currentOperatorName = computed(() => {
    const fromSession = this.authService.currentUserName();
    if (fromSession) return fromSession;
    const email = this.currentOperatorEmail();
    if (email === 'admin@jsoft.pe') return 'Carlos Becerra';
    return email.split('@')[0] || 'Operador';
  });

  protected readonly currentOperatorRole = computed(
    () => this.authService.currentUserRoles()[0] ?? 'Administrador General',
  );

  protected readonly currentOperatorBranch = computed(
    () => this.authService.session()?.nombreLocal ?? 'Sede Central Miraflores',
  );

  protected readonly currentOperatorInitials = computed(() => {
    const parts = this.currentOperatorName().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return this.currentOperatorName().slice(0, 2).toUpperCase();
  });

  protected readonly currentHeaderMeta = computed<HeaderMeta>(() => {
    const url = this.currentUrl();
    if (url.startsWith('/ventas/nueva-venta')) {
      return {
        title: 'Registrar nueva venta',
        subtitle: 'Emisión de boletas y facturas · Stock y Kardex en vivo',
      };
    }
    if (url.startsWith('/ventas')) {
      return {
        title: 'Comprobantes y caja',
        subtitle: 'Facturación electrónica, filtros por local y detalle de ítems',
      };
    }
    if (url.startsWith('/cobranzas')) {
      return {
        title: 'Cobranzas y cuotas',
        subtitle: 'Seguimiento de créditos, mora y bitácora de pagos',
      };
    }
    if (url.startsWith('/productos')) {
      return {
        title: 'Mantenimiento de productos',
        subtitle: 'Catálogo maestro de SKU, precios, marcas y control de stock mínimo',
      };
    }
    if (url.startsWith('/inventario')) {
      return {
        title: 'Inventario y kardex',
        subtitle: 'Existencias por almacén, alertas de reposición y movimientos',
      };
    }
    if (url.startsWith('/proveedores')) {
      return {
        title: 'Mantenimiento de proveedores',
        subtitle: 'Directorio de proveedores, RUC y contactos comerciales',
      };
    }
    if (url.startsWith('/compras')) {
      return {
        title: 'Órdenes de compra',
        subtitle: 'Órdenes de abastecimiento dirigidas a cada almacén',
      };
    }
    if (url.startsWith('/clientes')) {
      return {
        title: 'Clientes',
        subtitle: 'Maestro de personas naturales y jurídicas (DNI / RUC)',
      };
    }
    if (url.startsWith('/ofertas')) {
      return {
        title: 'Ofertas y descuentos',
        subtitle: 'Campañas activas por volumen y bonos de proveedor',
      };
    }
    if (url.startsWith('/usuarios')) {
      return {
        title: 'Usuarios y perfiles',
        subtitle: 'Control de acceso RBAC por módulo, opción y operación',
      };
    }
    if (url.startsWith('/configuracion')) {
      return {
        title: 'Locales y catálogos',
        subtitle: 'Sucursales, almacenes, monedas, series y medios de pago',
      };
    }
    return {
      title: 'Panel de Control Comercial',
      subtitle: 'Resumen ejecutivo de ventas, margen, cobranzas e inventario',
    };
  });

  constructor() {
    this.updateTitle(this.currentUrl());

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((e) => {
        this.currentUrl.set(e.urlAfterRedirects);
        this.mobileNavOpen.set(false);
        this.updateTitle(e.urlAfterRedirects);
      });

    void this.refreshAlerts();
  }

  // Verifico la vigencia de la Cookie HttpOnly contra el backend .NET y actualizo las alertas globales
  protected async hydrateFromApi(): Promise<void> {
    this.isSyncing.set(true);
    try {
      const stillValid = await this.authService.verifySessionWithServer();
      if (!stillValid) {
        this.appContext.clearAlerts();
        void this.router.navigate(['/'], { queryParams: { expired: '1' } });
        return;
      }
      await this.refreshAlerts();
      this.liveAnnouncement.set('Alertas y sesión sincronizadas.');
    } finally {
      this.isSyncing.set(false);
    }
  }

  private async refreshAlerts(): Promise<void> {
    try {
      const [products, cuotas] = await Promise.all([
        this.productosService.listar(),
        this.cobranzasService.listarCuotas(),
      ]);
      this.appContext.lowStockAlerts.set(products.filter((p) => p.stockActual <= p.stockMinimo));
      this.appContext.overdueAlerts.set(cuotas.filter((c) => c.estado === 'VEN'));
    } catch {
      // Si el backend no responde temporalmente, conservo el estado actual
    }
  }

  protected toggleDesktopSidebar(): void {
    this.desktopSidebarOpen.update((open) => {
      const next = !open;
      this.liveAnnouncement.set(next ? 'Barra lateral visible' : 'Barra lateral oculta');
      return next;
    });
  }

  protected openProfileDialog(): void {
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  protected closeProfileDialog(): void {
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
  }

  protected onProfileDialogBackdropClick(event: MouseEvent): void {
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }

  protected async signOutToLogin(): Promise<void> {
    this.closeProfileDialog();
    await this.authService.signOut();
    this.appContext.clearAlerts();
    this.liveAnnouncement.set('Sesión cerrada.');
    void this.router.navigateByUrl('/');
  }

  private updateTitle(url: string): void {
    this.pageTitle.setTitle(`${this.currentHeaderMeta().title} | JSoft System`);
    if (url.startsWith('/dashboard')) {
      this.pageTitle.setTitle('Panel de Control | JSoft System');
    }
  }
}
