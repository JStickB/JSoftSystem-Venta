import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { SalesReceipt } from '../models/sales-schema.model';

@Component({
  selector: 'app-receipt-detail-dialog',
  imports: [CurrencyPipe],
  template: `
    <dialog
      #dialogEl
      aria-labelledby="receipt-modal-title"
      (click)="onBackdropClick($event)"
      (close)="closed.emit()"
      class="m-auto w-[min(94vw,42rem)] max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-xs"
    >
      @if (receipt(); as rec) {
        <div class="theme-panel-card px-4 sm:px-6 py-4 sm:py-5 text-white flex items-start justify-between gap-4">
          <div>
            <p class="text-xs font-semibold text-white/80">{{ rec.tipoDocumentoDesc }}</p>
            <h2 id="receipt-modal-title" class="text-xl font-bold tracking-tight tabular-nums">
              {{ rec.numeroComprobante }}
            </h2>
            <p class="mt-1 text-sm text-white/85">
              {{ rec.clienteNombre }} · {{ rec.tipoPersona === 'JUR' ? 'RUC' : 'DNI' }} {{ rec.clienteDocumento }}
            </p>
          </div>
          <button
            type="button"
            (click)="close()"
            aria-label="Cerrar detalle de comprobante"
            class="h-9 w-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div class="p-4 sm:p-6 space-y-5">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Fecha y hora</p>
              <p class="mt-1 font-semibold text-ink tabular-nums">{{ rec.fechaEmision }} {{ rec.horaEmision }}</p>
            </div>
            <div class="rounded-xl bg-surface-muted border border-border p-3">
              <p class="text-ink-muted">Local</p>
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
            <h3 class="text-sm font-bold text-ink">Detalle de productos</h3>
            <div class="overflow-x-auto rounded-xl border border-border">
              <table class="w-full text-xs sm:text-sm border-collapse">
                <thead class="bg-surface-muted text-ink-muted">
                  <tr>
                    <th class="px-2.5 sm:px-3 py-2.5 text-start font-semibold">Producto</th>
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

          <div class="rounded-xl bg-surface-muted border border-border p-4 flex flex-wrap items-center justify-between gap-4 text-sm tabular-nums">
            <div class="space-y-1">
              <p class="text-xs text-ink-muted">
                Subtotal: <strong class="text-ink">{{ rec.importeSubTotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                · IGV (18%): <strong class="text-ink">{{ rec.importeIgv | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
              </p>
              <p class="text-xs text-ink-muted">
                Inicial cobrado: <strong class="text-success">{{ rec.montoInicial | currency: 'PEN' : 'S/ ' : '1.2-2' }}</strong>
                · Saldo pendiente:
                <strong [class]="rec.importePendiente > 0 ? 'text-error' : 'text-ink'">
                  {{ rec.importePendiente | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                </strong>
              </p>
            </div>
            <div class="text-end">
              <p class="text-xs text-ink-muted">Importe total</p>
              <p class="text-xl font-bold text-brand">
                {{ rec.importeTotal | currency: 'PEN' : 'S/ ' : '1.2-2' }}
              </p>
            </div>
          </div>

          <div class="flex justify-end">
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
  readonly receipt = input<SalesReceipt | null>(null);
  readonly closed = output<void>();

  private readonly dialogEl = viewChild<ElementRef<HTMLDialogElement>>('dialogEl');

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

  // Cierro el modal cuando hacen clic directo sobre el fondo del dialog
  protected onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }
}
