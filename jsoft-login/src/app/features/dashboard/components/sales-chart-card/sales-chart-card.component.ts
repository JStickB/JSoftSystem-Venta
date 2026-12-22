import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { DailySeriesPoint } from '../../../ventas/models/venta.model';

export interface PaymentMixEntry {
  label: string;
  amount: number;
  count: number;
  share: number;
}

@Component({
  selector: 'app-sales-chart-card',
  imports: [CurrencyPipe],
  templateUrl: './sales-chart-card.component.html',
  styleUrl: './sales-chart-card.component.css',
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
