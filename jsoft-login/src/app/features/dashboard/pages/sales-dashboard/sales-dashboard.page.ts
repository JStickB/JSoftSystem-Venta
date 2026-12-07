import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router /* , RouterLink */ } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeId } from '../../../../core/models/theme.model';
import { ThemeService } from '../../../../core/services/theme.service';
import { SchemeToggleComponent } from '../../../../shared/components/scheme-toggle/scheme-toggle.component';
import { ReceiptDetailDialogComponent } from '../../components/receipt-detail-dialog.component';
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
  tablesHint: string;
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

  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  protected readonly receiptsTable = viewChild<ElementRef<HTMLTableElement>>('receiptsTable');

  protected readonly activeSection = signal<DashboardSectionId>('overview');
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

  protected readonly navItems: readonly NavItem[] = [
    { id: 'overview', label: 'Resumen comercial', tablesHint: 'comprobante · kardex · cuota' },
    { id: 'invoices', label: 'Comprobantes y caja', tablesHint: 'comprobante · detalle_comprobante' },
    { id: 'collections', label: 'Cobranzas y cuotas', tablesHint: 'cuota · pago · medio_pago' },
    { id: 'inventory', label: 'Inventario y kardex', tablesHint: 'producto_almacen · oferta' },
    { id: 'purchases', label: 'Compras y proveedores', tablesHint: 'orden_compra · proveedor' },
    { id: 'schema', label: 'Análisis BD (27 tablas)', tablesHint: 'jsoftsystemventa depurada' },
  ];

  protected readonly periodOptions: readonly { value: PeriodFilter; label: string }[] = [
    { value: 'today', label: 'Hoy' },
    { value: 'week', label: '7 días' },
    { value: 'month', label: 'Mes actual' },
  ];

  protected readonly currentOperatorEmail = computed(
    () => this.authService.currentUserEmail() ?? 'admin@jsoft.pe',
  );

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

  protected readonly filteredSchemaTables = computed(() => {
    const domain = this.schemaDomainFilter();
    if (domain === 'ALL') return this.salesData.activeSchemaTables;
    return this.salesData.activeSchemaTables.filter((t) => t.domain === domain);
  });

  constructor() {
    this.pageTitle.setTitle('Dashboard de Ventas | JSoft System');
  }

  protected selectSection(sectionId: DashboardSectionId): void {
    this.activeSection.set(sectionId);
    this.mobileNavOpen.set(false);
    const label = this.navItems.find((n) => n.id === sectionId)?.label ?? sectionId;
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

  protected signOutToLogin(): void {
    this.authService.signOut();
    void this.router.navigateByUrl('/');
  }
}
