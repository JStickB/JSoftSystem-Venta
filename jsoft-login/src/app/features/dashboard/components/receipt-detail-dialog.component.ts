import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { SalesReceipt } from '../models/sales-schema.model';
import { SalesDataService } from '../services/sales-data.service';

@Component({
  selector: 'app-receipt-detail-dialog',
  imports: [CurrencyPipe],
  template: `
    <dialog
      #dialogEl
      aria-labelledby="receipt-modal-title"
      (click)="onBackdropClick($event)"
      (close)="closed.emit()"
      class="m-auto w-[min(95vw,48rem)] max-h-[92dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-xs"
    >
      @if (receipt(); as rec) {
        <div class="theme-panel-card px-4 sm:px-6 py-4 sm:py-5 text-white flex items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-xs font-semibold text-white/85">
                {{ rec.tipoDocumentoDesc }} · SUNAT {{ rec.codigoTipoSunat ?? '01' }}
              </p>
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                [class]="sunatBadgeClass(rec.estadoSunat)"
              >
                {{ sunatStatusLabel(rec.estadoSunat) }}
              </span>
            </div>
            <h2 id="receipt-modal-title" class="mt-0.5 text-xl font-bold tracking-tight tabular-nums">
              {{ rec.numeroComprobante }}
            </h2>
            <p class="mt-1 text-xs sm:text-sm text-white/85 truncate">
              Emisor: {{ salesData.companyConfig().razonSocial }} · RUC {{ salesData.companyConfig().ruc }}
            </p>
            <p class="text-xs text-white/75">
              Cliente: {{ rec.clienteNombre }} · {{ rec.tipoPersona === 'JUR' ? 'RUC' : 'DNI' }} {{ rec.clienteDocumento }}
            </p>
          </div>
          <button
            type="button"
            (click)="close()"
            aria-label="Cerrar detalle de comprobante"
            class="h-9 w-9 shrink-0 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div class="p-4 sm:p-6 space-y-5">
          <!-- Referencia obligatoria cuando es Nota de Crédito o Débito -->
          @if (rec.comprobanteRefNumero) {
            <div class="rounded-xl border border-brand/30 bg-accent-soft/60 px-4 py-3 text-xs space-y-1">
              <p class="font-bold text-brand">
                Documento modificado: <span class="tabular-nums">{{ rec.comprobanteRefNumero }}</span>
              </p>
              <p class="text-ink">
                Motivo SUNAT: <strong>{{ rec.motivoNotaDesc }}</strong>
              </p>
            </div>
          }

          <!-- Mensaje de constancia CDR devuelto por SUNAT/OSE -->
          @if (rec.mensajeSunat) {
            <div class="rounded-xl border border-border bg-surface-muted px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p class="font-semibold text-ink flex flex-wrap items-center gap-2">
                  <span>Respuesta SUNAT / OSE ({{ salesData.companyConfig().entornoSunat }})</span>
                  @if (rec.enviadoPorApiReal) {
                    <span class="rounded-full bg-success-bg text-success px-2 py-0.5 text-[10px] font-bold">
                      Validado en vivo · API .NET
                    </span>
                  }
                </p>
                <p class="text-ink-muted mt-0.5">{{ rec.mensajeSunat }}</p>
              </div>
              @if (rec.ticketBaja) {
                <span class="rounded-lg bg-surface border border-border px-2.5 py-1 font-mono text-[11px] text-ink">
                  Ticket: {{ rec.ticketBaja }}
                </span>
              }
            </div>
          }

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Fecha y hora</p>
              <p class="mt-1 font-semibold text-ink tabular-nums">{{ rec.fechaEmision }} {{ rec.horaEmision }}</p>
            </div>
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Local emisor</p>
              <p class="mt-1 font-semibold text-ink">{{ rec.localNombre }}</p>
            </div>
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Condición</p>
              <p class="mt-1 font-semibold text-ink">
                {{ rec.tipoPago === 'CRE' ? 'Crédito en cuotas' : 'Contado' }}
              </p>
            </div>
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Medio de pago</p>
              <p class="mt-1 font-semibold text-ink">{{ rec.medioPagoNombre }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <h3 class="text-sm font-bold text-ink">Detalle de ítems</h3>
            <div class="overflow-x-auto rounded-xl border border-border">
              <table class="w-full text-xs sm:text-sm border-collapse">
                <thead class="bg-surface-muted text-ink-muted">
                  <tr>
                    <th class="px-2.5 sm:px-3 py-2.5 text-start font-semibold">Descripción</th>
                    <th class="px-2 sm:px-3 py-2.5 text-end font-semibold">Cant.</th>
                    <th class="hidden sm:table-cell px-3 py-2.5 text-end font-semibold">P. Unit.</th>
                    <th class="px-2 sm:px-3 py-2.5 text-end font-semibold">Dscto.</th>
                    <th class="px-2.5 sm:px-3 py-2.5 text-end font-semibold">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of rec.detalles; track item.idProducto) {
                    <tr class="border-t border-border">
                      <td class="px-2.5 sm:px-3 py-2.5">
                        <p class="font-medium text-ink leading-snug">{{ item.descProducto }}</p>
                        <p class="text-[11px] text-ink-muted tabular-nums">
                          {{ item.codigoProducto }}
                          <span class="sm:hidden">· {{ item.precioUnitario | currency: 'PEN' : 'S/ ' : '1.2-2' }}</span>
                        </p>
                      </td>
                      <td class="px-2 sm:px-3 py-2.5 text-end tabular-nums">{{ item.cantidad }}</td>
                      <td class="hidden sm:table-cell px-3 py-2.5 text-end tabular-nums whitespace-nowrap">
                        {{ item.precioUnitario | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                      </td>
                      <td class="px-2 sm:px-3 py-2.5 text-end tabular-nums whitespace-nowrap text-ink-muted">
                        @if (item.importeDescuentoTotal > 0) {
                          -{{ item.importeDescuentoTotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                          @if (item.importeDescuentoProveedor > 0) {
                            <span class="block text-[10px] text-accent">
                              (Prov: {{ item.porcentajeDescuentoProveedor }}%)
                            </span>
                          }
                        } @else {
                          —
                        }
                      </td>
                      <td class="px-2.5 sm:px-3 py-2.5 text-end font-semibold tabular-nums whitespace-nowrap">
                        {{ item.importeFinal | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- Bloque de totales + Código QR oficial SUNAT -->
          <div class="rounded-xl bg-surface-muted border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm tabular-nums">
            <div class="flex items-center gap-3.5 min-w-0">
              <div
                class="h-24 w-24 shrink-0 rounded-xl bg-white p-1.5 border border-border shadow-2xs flex items-center justify-center"
                [attr.title]="'Cadena QR SUNAT: ' + qrPayload()"
              >
                <svg viewBox="0 0 21 21" class="h-full w-full" aria-label="Código QR del comprobante electrónico SUNAT">
                  <rect width="21" height="21" fill="#ffffff" />
                  @for (cell of qrCells(); track cell.key) {
                    <rect [attr.x]="cell.x" [attr.y]="cell.y" width="1" height="1" fill="#0f172a" />
                  }
                </svg>
              </div>
              <div class="space-y-1 min-w-0">
                <p class="text-[11px] font-bold uppercase tracking-wide text-brand">Representación impresa SUNAT</p>
                <p class="text-xs text-ink-muted">
                  Op. Gravada: <strong class="text-ink">{{ rec.importeSubTotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                  · IGV ({{ salesData.companyConfig().igvPorcentaje }}%): <strong class="text-ink">{{ rec.importeIgv | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                </p>
                <p class="text-xs text-ink-muted">
                  Inicial cobrado: <strong class="text-success">{{ rec.montoInicial | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                  · Saldo:
                  <strong [class]="rec.importePendiente > 0 ? 'text-error' : 'text-ink'">
                    {{ rec.importePendiente | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                  </strong>
                </p>
                <p class="text-[11px] font-mono text-ink-muted truncate">
                  Hash CPE: {{ rec.hashCpe ?? 'PENDIENTE' }}
                </p>
              </div>
            </div>
            <div class="text-end shrink-0">
              <p class="text-xs text-ink-muted">Importe total</p>
              <p class="text-2xl font-bold text-brand">
                {{ rec.importeTotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="downloadXml(rec)"
                class="touch-target rounded-xl border border-border-strong bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent transition-colors cursor-pointer"
              >
                Descargar XML
              </button>
              <button
                type="button"
                (click)="downloadCdr(rec)"
                [disabled]="rec.estadoSunat === 'PENDIENTE'"
                class="touch-target rounded-xl border border-border-strong bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Descargar CDR
              </button>
              <button
                type="button"
                (click)="printReceipt()"
                class="touch-target rounded-xl border border-border-strong bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent transition-colors cursor-pointer"
              >
                Imprimir / PDF
              </button>
            </div>

            <button
              type="button"
              (click)="close()"
              class="touch-target rounded-xl bg-brand text-brand-ink font-semibold px-5 py-2.5 text-sm hover:bg-brand-hover cursor-pointer"
            >
              Cerrar vista
            </button>
          </div>
        </div>
      }
    </dialog>
  `,
})
export class ReceiptDetailDialogComponent {
  protected readonly salesData = inject(SalesDataService);
  readonly receipt = input<SalesReceipt | null>(null);
  readonly closed = output<void>();

  private readonly dialogEl = viewChild<ElementRef<HTMLDialogElement>>('dialogEl');

  // Armo la cadena oficial que SUNAT exige incrustar en el código QR del comprobante
  protected readonly qrPayload = computed(() => {
    const rec = this.receipt();
    if (!rec) return '';
    const cfg = this.salesData.companyConfig();
    const [serie = '', corr = ''] = rec.numeroComprobante.split('-');
    const docClientCode = rec.tipoPersona === 'JUR' ? '6' : '1';
    return `${cfg.ruc}|${rec.codigoTipoSunat ?? '01'}|${serie}|${corr}|${rec.importeIgv.toFixed(2)}|${rec.importeTotal.toFixed(2)}|${rec.fechaEmision}|${docClientCode}|${rec.clienteDocumento}|${rec.hashCpe ?? ''}|`;
  });

  // Dibujo una matriz QR determinística (21x21 con 3 esquinas de posición) basada en el texto del comprobante
  protected readonly qrCells = computed(() => {
    const text = this.qrPayload();
    const cells: { key: string; x: number; y: number }[] = [];
    const isFinder = (x: number, y: number) =>
      (x < 7 && y < 7) || (x >= 14 && y < 7) || (x < 7 && y >= 14);
    const finderOn = (lx: number, ly: number) =>
      lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);

    let seed = 2166136261;
    for (let i = 0; i < text.length; i++) {
      seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
    }

    for (let y = 0; y < 21; y++) {
      for (let x = 0; x < 21; x++) {
        let on = false;
        if (isFinder(x, y)) {
          const lx = x >= 14 ? x - 14 : x;
          const ly = y >= 14 ? y - 14 : y;
          on = finderOn(lx, ly);
        } else {
          const bit = Math.abs(Math.imul(seed ^ (x * 37 + y * 97), 2654435761)) % 3;
          on = bit === 0;
        }
        if (on) cells.push({ key: `${x}-${y}`, x, y });
      }
    }
    return cells;
  });

  open(): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  close(): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
  }

  protected sunatStatusLabel(status?: string): string {
    switch (status) {
      case 'ACEPTADO':
        return 'SUNAT: Aceptado';
      case 'PENDIENTE':
        return 'SUNAT: Pendiente';
      case 'OBSERVADO':
        return 'SUNAT: Observado';
      case 'RECHAZADO':
        return 'SUNAT: Rechazado';
      case 'ANULADO':
        return 'SUNAT: Anulado';
      default:
        return 'SUNAT: Aceptado';
    }
  }

  protected sunatBadgeClass(status?: string): string {
    switch (status) {
      case 'PENDIENTE':
      case 'OBSERVADO':
        return 'bg-amber-400/25 text-amber-100 border border-amber-300/40';
      case 'RECHAZADO':
      case 'ANULADO':
        return 'bg-rose-500/30 text-rose-100 border border-rose-300/40';
      default:
        return 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40';
    }
  }

  // Si vino de nuestra API .NET descargo el XML firmado real; si no, genero uno de prueba local
  protected downloadXml(rec: SalesReceipt): void {
    if (rec.urlXmlReal) {
      window.open(rec.urlXmlReal, '_blank', 'noopener');
      return;
    }
    const cfg = this.salesData.companyConfig();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>2.0</cbc:CustomizationID>
  <cbc:ID>${rec.numeroComprobante}</cbc:ID>
  <cbc:IssueDate>${rec.fechaEmision}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>${rec.codigoTipoSunat ?? '01'}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>PEN</cbc:DocumentCurrencyCode>
  <!-- Emisor: ${cfg.ruc} - ${cfg.razonSocial} (Ubigeo ${cfg.ubigeo}) -->
  <!-- Cliente: ${rec.clienteDocumento} - ${rec.clienteNombre} -->
  <!-- Subtotal: ${rec.importeSubTotal.toFixed(2)} | IGV: ${rec.importeIgv.toFixed(2)} | Total: ${rec.importeTotal.toFixed(2)} -->
  <!-- DigestValue: ${rec.hashCpe ?? ''} -->
</Invoice>`;
    this.triggerDownload(`${cfg.ruc}-${rec.codigoTipoSunat ?? '01'}-${rec.numeroComprobante}.xml`, xml, 'application/xml');
  }

  // Si vino de nuestra API .NET descargo el CDR oficial de SUNAT BETA; si no, uno simulado
  protected downloadCdr(rec: SalesReceipt): void {
    if (rec.urlCdrReal) {
      window.open(rec.urlCdrReal, '_blank', 'noopener');
      return;
    }
    const cfg = this.salesData.companyConfig();
    const cdr = `<?xml version="1.0" encoding="UTF-8"?>
<ApplicationResponse>
  <ResponseCode>${rec.codigoRespuestaSunat || '0'}</ResponseCode>
  <DocumentID>${rec.numeroComprobante}</DocumentID>
  <Description>${rec.mensajeSunat ?? 'Aceptado por SUNAT'}</Description>
  <Environment>${cfg.entornoSunat}</Environment>
</ApplicationResponse>`;
    this.triggerDownload(`R-${cfg.ruc}-${rec.codigoTipoSunat ?? '01'}-${rec.numeroComprobante}.xml`, cdr, 'application/xml');
  }

  protected printReceipt(): void {
    window.print();
  }

  private triggerDownload(filename: string, content: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Cierro el modal cuando hacen clic directo sobre el fondo del dialog
  protected onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }
}
