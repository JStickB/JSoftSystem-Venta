import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { DailySeriesPoint } from '../models/sales-schema.model';

export interface PaymentMixEntry {
  label: string;
  amount: number;
  count: number;
  share: number;
}

@Component({
  selector: 'app-sales-chart-card',
  imports: [CurrencyPipe],
  template: `
    <section
      aria-labelledby="chart-section-heading"
      class="theme-card bg-surface border border-border shadow-lg p-5 sm:p-6 flex flex-col gap-5 h-full"
    >
      <div class="flex flex-wrap xl:flex-nowrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 id="chart-section-heading" class="text-lg font-bold tracking-tight text-ink">
            Ritmo comercial de los últimos 7 días
          </h2>
          <p class="mt-0.5 text-[13px] text-ink-muted">
            Comprobantes emitidos frente a compras ingresadas a almacén
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Vistas del gráfico comercial"
          class="inline-flex shrink-0 items-center border-b border-border gap-1"
        >
          <button
            type="button"
            role="tab"
            id="tab-series"
            [attr.aria-selected]="activeTab() === 'series'"
            (click)="activeTab.set('series')"
            class="dash-tab px-2.5 py-2 text-[13px] font-semibold text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
          >
            Ventas vs. Compras
          </button>
          <button
            type="button"
            role="tab"
            id="tab-channels"
            [attr.aria-selected]="activeTab() === 'channels'"
            (click)="activeTab.set('channels')"
            class="dash-tab px-2.5 py-2 text-[13px] font-semibold text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
          >
            Medios de pago
          </button>
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-series"
        [hidden]="activeTab() !== 'series'"
        class="flex-1 flex flex-col gap-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div class="flex items-center gap-4">
            <span class="inline-flex items-center gap-1.5 font-medium text-ink">
              <span class="palette-swatch-dot h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true"></span>
              Ventas facturadas
            </span>
            <span class="inline-flex items-center gap-1.5 font-medium text-ink-muted">
              <span class="palette-swatch-dot h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true"></span>
              Órdenes de compra
            </span>
          </div>

          @if (selectedPoint(); as pt) {
            <div class="rounded-lg bg-surface-muted border border-border px-3 py-1.5 text-[13px] tabular-nums flex items-center gap-2.5">
              <span class="font-semibold text-ink">{{ pt.fullDate }}</span>
              <span class="text-brand font-bold">
                {{ pt.ventas | currency: 'PEN' : 'S/ ' : '1.0-0' }}
              </span>
              <span class="text-ink-muted">
                ({{ pt.comprobantesCount }} comp.)
              </span>
            </div>
          }
        </div>

        <div class="w-full flex-1 flex items-center">
          <svg
            viewBox="0 0 640 220"
            class="w-full min-w-0 h-auto max-h-72 block select-none"
            role="img"
            aria-label="Gráfico de barras de ventas diarias y compras de los últimos 7 días"
          >
            @for (lineY of [30, 75, 120, 165]; track lineY) {
              <line
                x1="44"
                [attr.y1]="lineY"
                x2="624"
                [attr.y2]="lineY"
                stroke="var(--theme-border)"
                stroke-dasharray="4 4"
                stroke-width="1"
              />
            }
            <line x1="44" y1="185" x2="624" y2="185" stroke="var(--theme-border-strong)" stroke-width="1" />

            <text x="6" y="34" fill="var(--theme-ink-muted)" font-size="10">15k</text>
            <text x="6" y="79" fill="var(--theme-ink-muted)" font-size="10">10k</text>
            <text x="12" y="124" fill="var(--theme-ink-muted)" font-size="10">5k</text>
            <text x="20" y="188" fill="var(--theme-ink-muted)" font-size="10">0</text>

            @for (bar of chartBars(); track bar.label) {
              <g
                class="cursor-pointer"
                tabindex="0"
                [attr.aria-label]="bar.fullDate + ': ventas ' + bar.ventas + ' soles, compras ' + bar.compras + ' soles'"
                (mouseenter)="hoveredIndex.set($index)"
                (focus)="hoveredIndex.set($index)"
                (mouseleave)="hoveredIndex.set(null)"
              >
                <rect
                  [attr.x]="bar.groupX - 10"
                  y="18"
                  width="68"
                  height="167"
                  rx="10"
                  [attr.fill]="hoveredIndex() === $index ? 'var(--theme-accent-soft)' : 'transparent'"
                />
                <rect
                  [attr.x]="bar.groupX"
                  [attr.y]="bar.salesY"
                  width="22"
                  [attr.height]="bar.salesHeight"
                  rx="6"
                  class="palette-swatch-dot chart-bar-rect"
                  fill="var(--theme-brand)"
                  [attr.opacity]="hoveredIndex() === null || hoveredIndex() === $index ? 1 : 0.65"
                />
                <rect
                  [attr.x]="bar.groupX + 26"
                  [attr.y]="bar.purchaseY"
                  width="22"
                  [attr.height]="bar.purchaseHeight"
                  rx="6"
                  class="palette-swatch-dot chart-bar-rect"
                  fill="var(--theme-accent)"
                  [attr.opacity]="hoveredIndex() === null || hoveredIndex() === $index ? 0.85 : 0.45"
                />
                <text
                  [attr.x]="bar.groupX + 24"
                  y="206"
                  text-anchor="middle"
                  fill="var(--theme-ink-muted)"
                  font-size="11"
                  font-weight="600"
                >
                  {{ bar.label }}
                </text>
              </g>
            }
          </svg>
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-channels"
        [hidden]="activeTab() !== 'channels'"
        class="flex flex-col gap-4 pt-1"
      >
        @if (paymentMix().length === 0) {
          <p class="text-sm text-ink-muted py-6 text-center">
            No hay comprobantes registrados para el filtro seleccionado.
          </p>
        } @else {
          <div class="space-y-3.5">
            @for (item of paymentMix(); track item.label) {
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2 text-sm">
                  <span class="font-semibold text-ink">{{ item.label }}</span>
                  <span class="tabular-nums text-ink-muted">
                    <strong class="text-ink">
                      {{ item.amount | currency: 'PEN' : 'S/ ' : '1.2-2' }}
                    </strong>
                    ({{ item.share }}% · {{ item.count }} op.)
                  </span>
                </div>
                <div
                  role="progressbar"
                  [attr.aria-valuenow]="item.share"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  [attr.aria-label]="item.label + ': ' + item.share + '%'"
                  class="w-full h-2.5 rounded-full bg-surface-muted border border-border overflow-hidden"
                >
                  <div
                    class="palette-swatch-dot h-full rounded-full bg-brand transition-[width] duration-300 ease-out"
                    [style.width.%]="item.share"
                  ></div>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .dash-tab {
      position: relative;
      transition: color 150ms ease;
    }
    .dash-tab[aria-selected='true'] {
      color: var(--theme-brand);
    }
    .dash-tab[aria-selected='true']::after {
      content: '';
      position: absolute;
      inset: auto 0 -1px;
      border-block-end: 3px solid var(--theme-brand);
    }
    .chart-bar-rect {
      transition:
        height 320ms cubic-bezier(0.22, 1, 0.36, 1),
        y 320ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 180ms ease;
    }
  `,
})
export class SalesChartCardComponent {
  readonly series = input.required<readonly DailySeriesPoint[]>();
  readonly paymentMix = input.required<readonly PaymentMixEntry[]>();

  protected readonly activeTab = signal<'series' | 'channels'>('series');
  protected readonly hoveredIndex = signal<number | null>(null);

  // Muestro el punto sobre el que está el cursor o el último día por defecto
  protected readonly selectedPoint = computed(() => {
    const idx = this.hoveredIndex();
    const list = this.series();
    return idx !== null ? list[idx] ?? null : list[list.length - 1] ?? null;
  });

  // Calculo las coordenadas y alturas de cada par de barras según el monto máximo de la semana
  protected readonly chartBars = computed(() => {
    const list = this.series();
    const maxVal = Math.max(...list.map((p) => Math.max(p.ventas, p.compras)), 15000);
    const baseline = 185;
    const maxHeight = 155;

    return list.map((point, index) => {
      const salesHeight = Math.max(6, Math.round((point.ventas / maxVal) * maxHeight));
      const purchaseHeight = Math.max(6, Math.round((point.compras / maxVal) * maxHeight));
      const groupX = 64 + index * 80;
      return {
        ...point,
        groupX,
        salesHeight,
        salesY: baseline - salesHeight,
        purchaseHeight,
        purchaseY: baseline - purchaseHeight,
      };
    });
  });
}
