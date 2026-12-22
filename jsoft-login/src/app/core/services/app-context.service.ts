import { Injectable, signal } from '@angular/core';
import { InstallmentRecord } from '../../features/cobranzas/models/cobranza.model';
import { ProductInventoryItem } from '../../features/productos/models/producto.model';

// Estado global mínimo compartido por el layout (filtro de local, alertas del header y preselección hacia POS)
@Injectable({ providedIn: 'root' })
export class AppContextService {
  readonly selectedLocalId = signal<number | 'all'>('all');
  readonly preselectedProductForSale = signal<string | null>(null);
  readonly lowStockAlerts = signal<ProductInventoryItem[]>([]);
  readonly overdueAlerts = signal<InstallmentRecord[]>([]);

  clearAlerts(): void {
    this.lowStockAlerts.set([]);
    this.overdueAlerts.set([]);
  }
}
