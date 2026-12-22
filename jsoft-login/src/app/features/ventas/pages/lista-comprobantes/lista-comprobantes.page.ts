import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { AppContextService } from '../../../../core/services/app-context.service';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { ReceiptDetailDialogComponent } from '../../components/receipt-detail-dialog/receipt-detail-dialog.component';
import {
  DocumentTypeCode,
  PaymentTermCode,
  SalesReceipt,
  SunatStatusCode,
  SunatVoidCommunication,
} from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';

const COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

// Página del módulo Ventas: llama directamente a VentasService
@Component({
  selector: 'app-lista-comprobantes-page',
  imports: [CurrencyPipe, FormsModule, RouterLink, ReceiptDetailDialogComponent, PaginadorComponent],
  templateUrl: './lista-comprobantes.page.html',
})
export class ListaComprobantesPage {
  protected readonly ventasService = inject(VentasService);
  protected readonly appContext = inject(AppContextService);
  private readonly configService = inject(ConfiguracionService);
  private readonly authService = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);

  readonly tamanoPagina = 10;

  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  private readonly noteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('noteDialog');
  private readonly voidDialogRef = viewChild<ElementRef<HTMLDialogElement>>('voidDialog');

  protected readonly receipts = signal<SalesReceipt[]>([]);
  protected readonly sunatCommunications = signal<SunatVoidCommunication[]>([]);
  protected readonly branches = signal<StoreBranch[]>([]);

  protected readonly selectedReceipt = signal<SalesReceipt | null>(null);
  protected readonly liveAnnouncement = signal('');
  protected readonly sendingSunatId = signal<string | null>(null);

  protected readonly searchQuery = signal('');
  protected readonly docFilter = signal<DocumentTypeCode | 'ALL'>('ALL');
  protected readonly termFilter = signal<PaymentTermCode | 'ALL'>('ALL');
  protected readonly sunatStatusFilter = signal<SunatStatusCode | 'ALL'>('ALL');
  protected readonly sortColumn = signal<'numero' | 'cliente' | 'total' | 'pendiente'>('numero');
  protected readonly sortDirection = signal<'ascending' | 'descending'>('descending');
  protected readonly paginaActual = signal(1);

  protected readonly noteOriginReceipt = signal<SalesReceipt | null>(null);
  protected readonly noteType = signal<'NCR' | 'NDB'>('NCR');
  protected readonly noteReasonCode = signal('01');
  protected readonly noteSustento = signal('');
  protected readonly noteAmount = signal<number>(0);
  protected readonly noteFullVoid = signal(true);

  protected readonly voidOriginReceipt = signal<SalesReceipt | null>(null);
  protected readonly voidReason = signal('');

  protected readonly creditNoteReasons = [
    { code: '01', label: '01 — Anulación de la operación' },
    { code: '02', label: '02 — Anulación por error en el RUC' },
    { code: '04', label: '04 — Descuento global' },
    { code: '06', label: '06 — Devolución total' },
    { code: '07', label: '07 — Devolución por ítem' },
  ] as const;

  protected readonly debitNoteReasons = [
    { code: '01', label: '01 — Intereses por mora' },
    { code: '02', label: '02 — Aumento en el valor' },
    { code: '03', label: '03 — Penalidades / otros conceptos' },
  ] as const;

  protected readonly sortedReceipts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const loc = this.appContext.selectedLocalId();
    const doc = this.docFilter();
    const term = this.termFilter();
    const sunatStatus = this.sunatStatusFilter();
    const col = this.sortColumn();
    const dir = this.sortDirection() === 'ascending' ? 1 : -1;

    const list = this.receipts().filter((rec) => {
      const matchLoc = loc === 'all' || rec.idLocal === loc;
      const matchDoc = doc === 'ALL' || rec.tipoDocumento === doc;
      const matchTerm = term === 'ALL' || rec.tipoPago === term;
      const matchSunat = sunatStatus === 'ALL' || (rec.estadoSunat ?? 'ACEPTADO') === sunatStatus;
      const matchQuery =
        !query ||
        rec.numeroComprobante.toLowerCase().includes(query) ||
        rec.clienteNombre.toLowerCase().includes(query) ||
        rec.clienteDocumento.toLowerCase().includes(query);
      return matchLoc && matchDoc && matchTerm && matchSunat && matchQuery;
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

  protected readonly sortedReceiptsTotal = computed(() =>
    this.sortedReceipts().reduce((sum, rec) => sum + rec.importeTotal, 0),
  );

  // Calculo el total de páginas según los comprobantes filtrados (10 por página)
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.sortedReceipts().length / this.tamanoPagina)),
  );

  // Devuelvo únicamente los 10 comprobantes correspondientes a la página actual
  protected readonly comprobantesPaginados = computed(() => {
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.sortedReceipts().slice(inicio, inicio + this.tamanoPagina);
  });

  // Etiqueta del rango visible (por ejemplo: "1–10")
  protected readonly rangoPagina = computed(() => {
    const total = this.sortedReceipts().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.loadData();
  }

  // Cargo comprobantes, bajas SUNAT y locales comerciales
  protected async loadData(): Promise<void> {
    try {
      const [receipts, bajas, branches] = await Promise.all([
        this.ventasService.listar(),
        this.ventasService.listarBajas(),
        this.configService.listarLocales(),
      ]);
      this.receipts.set(receipts);
      this.sunatCommunications.set(bajas);
      this.branches.set(branches);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de comprobantes.'));
    }
  }

  // Actualizo el buscador de texto y regreso a la primera página
  protected alCambiarBusqueda(valor: string): void {
    this.searchQuery.set(valor);
    this.paginaActual.set(1);
  }

  // Actualizo el filtro de tipo de documento y regreso a la primera página
  protected alCambiarTipoDoc(valor: DocumentTypeCode | 'ALL'): void {
    this.docFilter.set(valor);
    this.paginaActual.set(1);
  }

  // Actualizo el filtro de condición de pago y regreso a la primera página
  protected alCambiarCondicionPago(valor: PaymentTermCode | 'ALL'): void {
    this.termFilter.set(valor);
    this.paginaActual.set(1);
  }

  // Actualizo el filtro de estado SUNAT y regreso a la primera página
  protected alCambiarEstadoSunat(valor: SunatStatusCode | 'ALL'): void {
    this.sunatStatusFilter.set(valor);
    this.paginaActual.set(1);
  }

  // Cambio el local seleccionado y regreso a la primera página
  protected selectBranch(value: string): void {
    this.appContext.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
    this.paginaActual.set(1);
  }

  // Navego a la página indicada dentro del rango válido
  protected irAPagina(pagina: number): void {
    this.paginaActual.set(Math.max(1, Math.min(pagina, this.totalPaginas())));
  }

  protected sortBy(column: 'numero' | 'cliente' | 'total' | 'pendiente'): void {
    if (this.sortColumn() === column) {
      this.sortDirection.update((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      this.sortColumn.set(column);
      this.sortDirection.set(column === 'total' || column === 'pendiente' ? 'descending' : 'ascending');
    }
  }

  protected sunatStatusBadge(status?: SunatStatusCode): string {
    switch (status) {
      case 'PENDIENTE':
      case 'OBSERVADO':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30';
      case 'RECHAZADO':
      case 'ANULADO':
        return 'bg-error-bg text-error border border-error/30';
      default:
        return 'bg-success-bg text-success border border-success/25';
    }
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

  // Reenvío un comprobante pendiente u observado a SUNAT Beta
  protected async resendReceiptToSunat(rec: SalesReceipt): Promise<void> {
    if (this.sendingSunatId()) return;
    this.sendingSunatId.set(rec.idComprobante);
    try {
      const updated = await this.ventasService.reenviarSunat(rec.idComprobante);
      await this.loadData();
      if (updated) {
        const mensaje = `Comprobante ${updated.numeroComprobante}: ${updated.estadoSunat}.`;
        this.liveAnnouncement.set(mensaje);
        this.notificacion.mostrarExito(mensaje);
      }
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo reenviar el comprobante a SUNAT.'));
    } finally {
      this.sendingSunatId.set(null);
    }
  }

  protected openNoteDialog(rec: SalesReceipt, type: 'NCR' | 'NDB' = 'NCR'): void {
    this.noteOriginReceipt.set(rec);
    this.noteType.set(type);
    this.noteReasonCode.set('01');
    this.noteSustento.set('');
    this.noteFullVoid.set(type === 'NCR');
    this.noteAmount.set(type === 'NCR' ? rec.importeTotal : Number((rec.importeTotal * 0.05).toFixed(2)));
    setTimeout(() => {
      const dlg = this.noteDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected onNoteTypeChange(type: 'NCR' | 'NDB'): void {
    this.noteType.set(type);
    this.noteReasonCode.set('01');
    const origin = this.noteOriginReceipt();
    if (type === 'NCR') {
      this.noteFullVoid.set(true);
      this.noteAmount.set(origin?.importeTotal ?? 0);
    } else {
      this.noteFullVoid.set(false);
      this.noteAmount.set(Number(((origin?.importeTotal ?? 100) * 0.05).toFixed(2)));
    }
  }

  protected closeNoteDialog(): void {
    const dlg = this.noteDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.noteOriginReceipt.set(null);
  }

  // Emito una Nota de Crédito (07) o Nota de Débito (08) vinculada al comprobante de origen
  protected async submitCreditOrDebitNote(event: Event): Promise<void> {
    event.preventDefault();
    const origin = this.noteOriginReceipt();
    if (!origin) return;
    const reasons = this.noteType() === 'NCR' ? this.creditNoteReasons : this.debitNoteReasons;
    const found = reasons.find((r) => r.code === this.noteReasonCode());
    const desc = found ? found.label.replace(/^\d+\s—\s/, '') : 'Ajuste de comprobante';

    try {
      const note = await this.ventasService.emitirNota(
        {
          idComprobanteOrigen: origin.idComprobante,
          tipoNota: this.noteType(),
          codigoMotivo: this.noteReasonCode(),
          descripcionMotivo: desc,
          sustento: this.noteSustento(),
          montoAjuste: Number(this.noteAmount()) || 0,
          anularTotal: this.noteType() === 'NCR' && this.noteFullVoid(),
        },
        origin,
      );
      await this.loadData();
      this.closeNoteDialog();
      this.notificacion.mostrarExito(`Nota ${note.numeroComprobante} emitida correctamente.`);
      this.openReceiptDetail(note);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo emitir la nota de crédito o débito.'));
    }
  }

  protected openVoidDialog(rec: SalesReceipt): void {
    this.voidOriginReceipt.set(rec);
    this.voidReason.set('');
    setTimeout(() => {
      const dlg = this.voidDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeVoidDialog(): void {
    const dlg = this.voidDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.voidOriginReceipt.set(null);
  }

  // Envío la Comunicación de Baja (RA) o Resumen Diario (RC) a SUNAT
  protected async submitVoidCommunication(event: Event): Promise<void> {
    event.preventDefault();
    const origin = this.voidOriginReceipt();
    if (!origin) return;
    try {
      const comm = await this.ventasService.enviarBaja(origin, this.voidReason());
      await this.loadData();
      this.closeVoidDialog();
      const mensaje = `Comprobante ${comm.numeroComprobante} dado de baja (${comm.identificador}).`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo enviar la comunicación de baja.'));
    }
  }
}
