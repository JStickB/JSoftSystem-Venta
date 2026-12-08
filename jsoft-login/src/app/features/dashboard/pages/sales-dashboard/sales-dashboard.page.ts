import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router /* , RouterLink */ } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeId } from '../../../../core/models/theme.model';
import { ThemeService } from '../../../../core/services/theme.service';
import { SchemeToggleComponent } from '../../../../shared/components/scheme-toggle/scheme-toggle.component';
import { ReceiptDetailDialogComponent } from '../../components/receipt-detail-dialog.component';
import { SaleRegisterComponent } from '../../components/sale-register/sale-register.component';
import { SalesChartCardComponent } from '../../components/sales-chart-card.component';
import {
  DashboardSectionId,
  DocumentTypeCode,
  PaymentTermCode,
  PeriodFilter,
  SalesReceipt,
} from '../../models/sales-schema.model';
import { SalesDataService } from '../../services/sales-data.service';

interface NavItem {
  id: DashboardSectionId;
  label: string;
  badge?: string;
}

interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

const COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

@Component({
  selector: 'app-sales-dashboard-page',
  imports: [
    CurrencyPipe,
    FormsModule,
    // RouterLink,
    SchemeToggleComponent,
    SalesChartCardComponent,
    ReceiptDetailDialogComponent,
    SaleRegisterComponent,
  ],
  templateUrl: './sales-dashboard.page.html',
  styleUrl: './sales-dashboard.page.css',
})
export class SalesDashboardPage {
  protected readonly salesData = inject(SalesDataService);
  protected readonly themeService = inject(ThemeService);
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly pageTitle = inject(Title);

  readonly initialSection = input<DashboardSectionId | undefined>(undefined);

  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  protected readonly receiptsTable = viewChild<ElementRef<HTMLTableElement>>('receiptsTable');
  private readonly profilePopoverRef = viewChild<ElementRef<HTMLElement>>('profilePopover');
  private readonly alertsPopoverRef = viewChild<ElementRef<HTMLElement>>('alertsPopover');
  private readonly profileDialogRef = viewChild<ElementRef<HTMLDialogElement>>('profileDialog');

  protected readonly activeSection = signal<DashboardSectionId>('overview');
  protected readonly preselectedProductForSale = signal<string | null>(null);
  protected readonly mobileNavOpen = signal(false);
  protected readonly desktopSidebarOpen = signal(true);
  protected readonly selectedReceipt = signal<SalesReceipt | null>(null);
  protected readonly liveAnnouncement = signal('');

  // Invoices filters & sort
  protected readonly searchQuery = signal('');
  protected readonly docFilter = signal<DocumentTypeCode | 'ALL'>('ALL');
  protected readonly termFilter = signal<PaymentTermCode | 'ALL'>('ALL');
  protected readonly sortColumn = signal<'numero' | 'cliente' | 'total' | 'pendiente'>('numero');
  protected readonly sortDirection = signal<'ascending' | 'descending'>('descending');

  // Installment payment selector
  protected readonly selectedPayMethodId = signal<number>(1);

  // Schema explorer filter
  protected readonly schemaDomainFilter = signal<string>('ALL');

  // Customers search filter
  protected readonly customerSearchQuery = signal('');

  protected readonly navGroups: readonly NavGroup[] = [
    {
      id: 'main',
      label: 'Principal',
      items: [{ id: 'overview', label: 'Resumen comercial' }],
    },
    {
      id: 'sales',
      label: 'Ventas y caja',
      items: [
        { id: 'invoices', label: 'Comprobantes y caja' },
        { id: 'collections', label: 'Cobranzas y cuotas' },
      ],
    },
    {
      id: 'warehouse',
      label: 'Almacén y compras',
      items: [
        { id: 'inventory', label: 'Inventario y kardex' },
        { id: 'purchases', label: 'Compras y proveedores' },
      ],
    },
    {
      id: 'commercial',
      label: 'Gestión comercial',
      items: [
        { id: 'customers', label: 'Clientes' },
        { id: 'offers', label: 'Ofertas y descuentos' },
      ],
    },
    {
      id: 'system',
      label: 'Configuración y sistema',
      items: [
        { id: 'users', label: 'Usuarios y perfiles' },
        { id: 'settings', label: 'Locales y catálogos' },
      ],
    },
  ];

  protected readonly systemOperators = [
    {
      codigo: 'ADMIN01',
      nombre: 'Carlos Alberto Becerra Rojas',
      correo: 'admin@jsoft.pe',
      perfil: 'Administrador General',
      local: 'Sede Central Miraflores',
      estado: 'ACT',
    },
    {
      codigo: 'VEND04',
      nombre: 'Andrea Lucía Paredes Quispe',
      correo: 'aparedes@jsoft.pe',
      perfil: 'Cajero / Vendedor de Tienda',
      local: 'Tienda MegaPlaza Norte',
      estado: 'ACT',
    },
    {
      codigo: 'VEND05',
      nombre: 'Diego Martín Huamán Torres',
      correo: 'dhuaman@jsoft.pe',
      perfil: 'Cajero / Vendedor de Tienda',
      local: 'Sucursal Arequipa Cayma',
      estado: 'ACT',
    },
  ] as const;

  protected readonly periodOptions: readonly { value: PeriodFilter; label: string }[] = [
    { value: 'today', label: 'Hoy' },
    { value: 'week', label: '7 días' },
    { value: 'month', label: 'Mes actual' },
  ];

  protected readonly currentOperatorEmail = computed(
    () => this.authService.currentUserEmail() ?? 'admin@jsoft.pe',
  );

  protected readonly currentOperatorName = computed(() => {
    const email = this.currentOperatorEmail();
    if (email === 'admin@jsoft.pe') return 'Carlos Becerra';
    const localPart = email.split('@')[0] || 'Operador';
    return localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  });

  protected readonly currentOperatorInitials = computed(() => {
    const parts = this.currentOperatorName().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return this.currentOperatorName().slice(0, 2).toUpperCase();
  });

  protected readonly totalAlertsCount = computed(
    () => this.salesData.lowStockProducts().length + this.salesData.creditHealth().overdueCount,
  );

  protected readonly currentHeaderMeta = computed(() => {
    switch (this.activeSection()) {
      case 'new-sale':
        return {
          title: 'Registrar nueva venta',
          subtitle: 'Emisión de boletas y facturas · Stock y Kardex en vivo',
        };
      case 'invoices':
        return {
          title: 'Comprobantes y caja',
          subtitle: 'Facturación electrónica, filtros por local y detalle de ítems',
        };
      case 'collections':
        return {
          title: 'Cobranzas y cuotas',
          subtitle: 'Seguimiento de créditos, mora y bitácora de pagos',
        };
      case 'inventory':
        return {
          title: 'Inventario y kardex',
          subtitle: 'Existencias por almacén, alertas de reposición y movimientos',
        };
      case 'purchases':
        return {
          title: 'Compras y proveedores',
          subtitle: 'Órdenes de compra dirigidas a cada almacén',
        };
      case 'customers':
        return {
          title: 'Clientes',
          subtitle: 'Maestro de personas naturales y jurídicas (DNI / RUC)',
        };
      case 'offers':
        return {
          title: 'Ofertas y descuentos',
          subtitle: 'Campañas activas por volumen y bonos de proveedor',
        };
      case 'users':
        return {
          title: 'Usuarios y perfiles',
          subtitle: 'Control de acceso RBAC por módulo, opción y operación',
        };
      case 'settings':
        return {
          title: 'Locales y catálogos',
          subtitle: 'Sucursales, almacenes, monedas, series y medios de pago',
        };
      case 'schema':
        return {
          title: 'Análisis BD (27 tablas)',
          subtitle: 'Arquitectura jsoftsystemventa depurada · 7 tablas de turnos excluidas',
        };
      default:
        return {
          title: 'Panel de Control Comercial',
          subtitle: 'Resumen ejecutivo de ventas, margen, cobranzas e inventario',
        };
    }
  });

  protected readonly sortedReceipts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const doc = this.docFilter();
    const term = this.termFilter();
    const col = this.sortColumn();
    const dir = this.sortDirection() === 'ascending' ? 1 : -1;

    const list = this.salesData.filteredReceipts().filter((rec) => {
      const matchDoc = doc === 'ALL' || rec.tipoDocumento === doc;
      const matchTerm = term === 'ALL' || rec.tipoPago === term;
      const matchQuery =
        !query ||
        rec.numeroComprobante.toLowerCase().includes(query) ||
        rec.clienteNombre.toLowerCase().includes(query) ||
        rec.clienteDocumento.toLowerCase().includes(query);
      return matchDoc && matchTerm && matchQuery;
    });

    return [...list].sort((a, b) => {
      switch (col) {
        case 'total':
          return (a.importeTotal - b.importeTotal) * dir;
        case 'pendiente':
          return (a.importePendiente - b.importePendiente) * dir;
        case 'cliente':
          return COLLATOR.compare(a.clienteNombre, b.clienteNombre) * dir;
        default:
          return COLLATOR.compare(a.numeroComprobante, b.numeroComprobante) * dir;
      }
    });
  });

  protected readonly schemaDomains = computed(() => [
    'ALL',
    ...Array.from(new Set(this.salesData.activeSchemaTables.map((t) => t.domain))),
  ]);

  protected readonly filteredCustomers = computed(() => {
    const q = this.customerSearchQuery().trim().toLowerCase();
    return this.salesData.customers().filter((c) => {
      if (!q) return true;
      return (
        c.razonSocial.toLowerCase().includes(q) ||
        c.numeroDocumento.toLowerCase().includes(q) ||
        c.codigoCliente.toLowerCase().includes(q) ||
        c.distrito.toLowerCase().includes(q)
      );
    });
  });

  protected readonly activeOfferProducts = computed(() =>
    this.salesData.products().filter((p) => !!p.ofertaActiva),
  );

  protected readonly filteredSchemaTables = computed(() => {
    const domain = this.schemaDomainFilter();
    if (domain === 'ALL') return this.salesData.activeSchemaTables;
    return this.salesData.activeSchemaTables.filter((t) => t.domain === domain);
  });

  constructor() {
    this.pageTitle.setTitle('Dashboard de Ventas | JSoft System');
    effect(() => {
      const target = this.initialSection();
      if (target) {
        this.activeSection.set(target);
      }
    });
  }

  protected openNewSale(preselectedProductId?: string): void {
    if (preselectedProductId) {
      this.preselectedProductForSale.set(preselectedProductId);
    }
    this.selectSection('new-sale');
  }

  protected onSaleRegistered(receipt: SalesReceipt): void {
    this.liveAnnouncement.set(
      `Comprobante ${receipt.numeroComprobante} registrado por S/ ${receipt.importeTotal.toFixed(2)}.`,
    );
  }

  protected selectSection(sectionId: DashboardSectionId): void {
    this.activeSection.set(sectionId);
    this.mobileNavOpen.set(false);
    const label =
      this.navGroups.flatMap((g) => g.items).find((n) => n.id === sectionId)?.label ?? sectionId;
    this.liveAnnouncement.set(`Vista cambiada a ${label}`);
  }

  protected toggleDesktopSidebar(): void {
    this.desktopSidebarOpen.update((open) => {
      const next = !open;
      this.liveAnnouncement.set(next ? 'Barra lateral visible' : 'Barra lateral oculta');
      return next;
    });
  }

  protected selectBranch(value: string): void {
    this.salesData.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
  }

  protected selectPeriod(period: PeriodFilter): void {
    this.salesData.selectedPeriod.set(period);
  }

  protected onThemeChange(themeId: string): void {
    this.themeService.setTheme(themeId as ThemeId);
  }

  protected sortBy(column: 'numero' | 'cliente' | 'total' | 'pendiente'): void {
    if (this.sortColumn() === column) {
      this.sortDirection.update((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      this.sortColumn.set(column);
      this.sortDirection.set(column === 'total' || column === 'pendiente' ? 'descending' : 'ascending');
    }
    const dirLabel = this.sortDirection() === 'ascending' ? 'ascendente' : 'descendente';
    this.liveAnnouncement.set(`Tabla ordenada por ${column} en orden ${dirLabel}`);
  }

  protected openReceiptDetail(receipt: SalesReceipt): void {
    this.selectedReceipt.set(receipt);
    setTimeout(() => this.receiptDialog()?.open(), 0);
  }

  protected payInstallment(idCuota: string): void {
    this.salesData.registerInstallmentPayment(
      idCuota,
      this.selectedPayMethodId(),
      `OP-${Math.floor(100000 + Math.random() * 899999)}`,
    );
    this.liveAnnouncement.set('Pago registrado en la tabla pago y saldo pendiente actualizado.');
  }

  protected restockFromAlert(idProducto: string, productName: string): void {
    this.salesData.restockProduct(idProducto, 8);
    this.liveAnnouncement.set(`Reposición de 8 unidades registrada en Kardex para ${productName}.`);
  }

  protected isNavItemActive(itemId: DashboardSectionId): boolean {
    const current = this.activeSection();
    if (current === 'new-sale' && itemId === 'invoices') return true;
    return current === itemId;
  }

  protected closeHeaderPopovers(): void {
    const profileEl = this.profilePopoverRef()?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    const alertsEl = this.alertsPopoverRef()?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    try {
      profileEl?.hidePopover?.();
    } catch {
      // Ignore if already closed or unsupported
    }
    try {
      alertsEl?.hidePopover?.();
    } catch {
      // Ignore if already closed or unsupported
    }
  }

  protected openProfileDialog(): void {
    this.closeHeaderPopovers();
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
      this.closeProfileDialog();
    }
  }

  protected navigateFromPopover(sectionId: DashboardSectionId): void {
    this.closeHeaderPopovers();
    this.selectSection(sectionId);
  }

  protected signOutToLogin(): void {
    this.closeHeaderPopovers();
    this.authService.signOut();
    void this.router.navigateByUrl('/');
  }
}
