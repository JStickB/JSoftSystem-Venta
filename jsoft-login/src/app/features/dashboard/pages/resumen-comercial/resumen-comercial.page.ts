import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppContextService } from '../../../../core/services/app-context.service';
import { InstallmentRecord } from '../../../cobranzas/models/cobranza.model';
import { CobranzasService } from '../../../cobranzas/services/cobranzas.service';
import { PurchaseOrderRecord } from '../../../compras/models/compra.model';
import { ComprasService } from '../../../compras/services/compras.service';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { InventarioService } from '../../../inventario/services/inventario.service';
import { ProductInventoryItem } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { ReceiptDetailDialogComponent } from '../../../ventas/components/receipt-detail-dialog/receipt-detail-dialog.component';
import { DailySeriesPoint, PeriodFilter, SalesReceipt } from '../../../ventas/models/venta.model';
import { VentasService } from '../../../ventas/services/ventas.service';
import {
  PaymentMixEntry,
  SalesChartCardComponent,
} from '../../components/sales-chart-card/sales-chart-card.component';

const COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

// Página exclusiva del módulo Dashboard: consulta directamente los servicios modulares sin God Service
@Component({
  selector: 'app-resumen-comercial-page',
  imports: [CurrencyPipe, FormsModule, RouterLink, SalesChartCardComponent, ReceiptDetailDialogComponent],
  templateUrl: './resumen-comercial.page.html',
})
export class ResumenComercialPage {
  protected readonly appContext = inject(AppContextService);
  private readonly ventasService = inject(VentasService);
  private readonly productosService = inject(ProductosService);
  private readonly inventarioService = inject(InventarioService);
  private readonly cobranzasService = inject(CobranzasService);
  private readonly comprasService = inject(ComprasService);
  private readonly configService = inject(ConfiguracionService);

  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  protected readonly selectedReceipt = signal<SalesReceipt | null>(null);
  protected readonly liveAnnouncement = signal('');

  protected readonly selectedPeriod = signal<PeriodFilter>('week');
  protected readonly sortColumn = signal<'numero' | 'cliente' | 'total' | 'pendiente'>('numero');
  protected readonly sortDirection = signal<'ascending' | 'descending'>('descending');

  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly receipts = signal<SalesReceipt[]>([]);
  protected readonly products = signal<ProductInventoryItem[]>([]);
  protected readonly installments = signal<InstallmentRecord[]>([]);
  protected readonly purchaseOrders = signal<PurchaseOrderRecord[]>([]);

  // Calculo la serie comercial de los últimos 7 días directamente desde ventas y compras reales de SQL Server
  protected readonly dailySeries = computed<readonly DailySeriesPoint[]>(() => {
    const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const hoy = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const porFecha = new Map<string, { ventas: number; compras: number; comprobantesCount: number }>();

    for (const r of this.receipts()) {
      if (r.estado === 'ANU') continue;
      const key = (r.fechaEmision || '').slice(0, 10);
      const actual = porFecha.get(key) ?? { ventas: 0, compras: 0, comprobantesCount: 0 };
      actual.ventas += r.importeTotal;
      actual.comprobantesCount += 1;
      porFecha.set(key, actual);
    }

    for (const po of this.purchaseOrders()) {
      const key = (po.fechaEmision || '').slice(0, 10);
      const actual = porFecha.get(key) ?? { ventas: 0, compras: 0, comprobantesCount: 0 };
      actual.compras += po.total;
      porFecha.set(key, actual);
    }

    const puntos: DailySeriesPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
      const iso = `${fecha.getFullYear()}-${pad2(fecha.getMonth() + 1)}-${pad2(fecha.getDate())}`;
      const datos = porFecha.get(iso) ?? { ventas: 0, compras: 0, comprobantesCount: 0 };
      puntos.push({
        label: i === 0 ? 'Hoy' : diasSemana[fecha.getDay()],
        fullDate: iso,
        ventas: Number(datos.ventas.toFixed(2)),
        compras: Number(datos.compras.toFixed(2)),
        comprobantesCount: datos.comprobantesCount,
      });
    }
    return puntos;
  });

  protected readonly periodOptions: readonly { value: PeriodFilter; label: string }[] = [
    { value: 'today', label: 'Hoy' },
    { value: 'week', label: '7 días' },
    { value: 'month', label: 'Mes actual' },
  ];

  protected readonly filteredReceipts = computed(() => {
    const loc = this.appContext.selectedLocalId();
    const period = this.selectedPeriod();
    return this.receipts().filter((r) => {
      const matchLoc = loc === 'all' || r.idLocal === loc;
      const matchPeriod =
        period === 'month' ||
        (period === 'week' && (r.periodBucket === 'today' || r.periodBucket === 'week')) ||
        (period === 'today' && r.periodBucket === 'today');
      return matchLoc && matchPeriod;
    });
  });

  protected readonly filteredPurchaseOrders = computed(() => {
    const loc = this.appContext.selectedLocalId();
    return this.purchaseOrders().filter((po) => loc === 'all' || po.idLocal === loc);
  });

  protected readonly lowStockProducts = computed(() => {
    const loc = this.appContext.selectedLocalId();
    return this.products().filter(
      (p) => (loc === 'all' || p.idLocal === loc) && p.stockActual <= p.stockMinimo,
    );
  });

  protected readonly kpiSummary = computed(() => {
    const recs = this.filteredReceipts();
    const prodMap = new Map(this.products().map((p) => [p.idProducto, p]));
    const totalVentas = recs.reduce((s, r) => s + r.importeTotal, 0);
    const totalIgv = recs.reduce((s, r) => s + r.importeIgv, 0);
    const totalPendiente = recs.reduce((s, r) => s + r.importePendiente, 0);
    let totalDescuentos = 0;
    let totalCosto = 0;
    for (const r of recs) {
      for (const d of r.detalles) {
        totalDescuentos += d.importeDescuentoTotal;
        const p = prodMap.get(d.idProducto);
        totalCosto += (p?.precioCosto ?? d.precioUnitario * 0.72) * d.cantidad;
      }
    }
    const margenBruto = Math.max(0, totalVentas - totalIgv - totalCosto);
    const margenPorcentaje = totalVentas > 0 ? Math.round((margenBruto / totalVentas) * 100) : 0;
    const ticketPromedio = recs.length > 0 ? totalVentas / recs.length : 0;
    return {
      comprobantesCount: recs.length,
      totalVentas,
      totalIgv,
      totalPendiente,
      totalDescuentos,
      margenBruto,
      margenPorcentaje,
      ticketPromedio,
    };
  });

  protected readonly creditHealth = computed(() => {
    const all = this.installments();
    const overdue = all.filter((c) => c.estado === 'VEN');
    const pending = all.filter((c) => c.estado === 'PEN');
    return {
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, c) => s + c.importeValorCuota + c.mora, 0),
      moraTotal: overdue.reduce((s, c) => s + c.mora, 0),
      pendingCount: pending.length,
    };
  });

  protected readonly paymentMethodMix = computed<readonly PaymentMixEntry[]>(() => {
    const totals = new Map<string, { label: string; amount: number; count: number }>();
    for (const r of this.filteredReceipts()) {
      const cur = totals.get(r.medioPagoNombre) ?? { label: r.medioPagoNombre, amount: 0, count: 0 };
      cur.amount += r.importeTotal;
      cur.count += 1;
      totals.set(r.medioPagoNombre, cur);
    }
    const grandTotal = Array.from(totals.values()).reduce((s, x) => s + x.amount, 0) || 1;
    return Array.from(totals.values())
      .map((e) => ({ ...e, share: Math.round((e.amount / grandTotal) * 100) }))
      .sort((a, b) => b.amount - a.amount);
  });

  protected readonly sortedReceipts = computed(() => {
    const col = this.sortColumn();
    const dir = this.sortDirection() === 'ascending' ? 1 : -1;
    return [...this.filteredReceipts()].sort((a, b) => {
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

  constructor() {
    void this.loadDashboard();
  }

  protected async loadDashboard(): Promise<void> {
    const [branches, receipts, products, installments, purchases] = await Promise.all([
      this.configService.listarLocales(),
      this.ventasService.listar(),
      this.productosService.listar(),
      this.cobranzasService.listarCuotas(),
      this.comprasService.listar(),
    ]);
    this.branches.set(branches);
    this.receipts.set(receipts);
    this.products.set(products);
    this.installments.set(installments);
    this.purchaseOrders.set(purchases);

    this.appContext.lowStockAlerts.set(products.filter((p) => p.stockActual <= p.stockMinimo));
    this.appContext.overdueAlerts.set(installments.filter((c) => c.estado === 'VEN'));
  }

  protected selectBranch(value: string): void {
    this.appContext.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
  }

  protected sortBy(column: 'numero' | 'cliente' | 'total' | 'pendiente'): void {
    if (this.sortColumn() === column) {
      this.sortDirection.update((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      this.sortColumn.set(column);
      this.sortDirection.set(column === 'total' || column === 'pendiente' ? 'descending' : 'ascending');
    }
  }

  protected async restockFromAlert(prod: ProductInventoryItem): Promise<void> {
    await this.inventarioService.registrarReposicion(prod, 8);
    await this.loadDashboard();
    this.liveAnnouncement.set(`Reposición de 8 unidades registrada en Kardex para ${prod.descProducto}.`);
  }

  protected openReceiptDetail(receipt: SalesReceipt): void {
    this.selectedReceipt.set(receipt);
    setTimeout(() => this.receiptDialog()?.open(), 0);
    if (receipt.detalles.length === 0) {
      void this.ventasService.obtenerDetalle(receipt.idComprobante).then((full) => {
        if (full && this.selectedReceipt()?.idComprobante === full.idComprobante) {
          this.selectedReceipt.set(full);
        }
      });
    }
  }
}
