import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { AppContextService } from '../../../../core/services/app-context.service';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { PurchaseOrderRecord } from '../../models/compra.model';
import { ComprasService } from '../../services/compras.service';

// Página del módulo Órdenes de Compra: llama directamente a ComprasService
@Component({
  selector: 'app-lista-compras-page',
  imports: [CurrencyPipe, FormsModule, RouterLink, PaginadorComponent],
  templateUrl: './lista-compras.page.html',
})
export class ListaComprasPage {
  protected readonly appContext = inject(AppContextService);
  private readonly comprasService = inject(ComprasService);
  private readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);

  readonly tamanoPagina = 10;

  protected readonly purchaseOrders = signal<PurchaseOrderRecord[]>([]);
  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly paginaActual = signal(1);

  protected readonly filteredPurchaseOrders = computed(() => {
    const loc = this.appContext.selectedLocalId();
    return this.purchaseOrders().filter((po) => loc === 'all' || po.idLocal === loc);
  });

  protected readonly filteredPurchasesTotal = computed(() =>
    this.filteredPurchaseOrders().reduce((sum, po) => sum + po.total, 0),
  );

  // Calculo paginación de 10 órdenes por página
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.filteredPurchaseOrders().length / this.tamanoPagina)),
  );

  protected readonly ordenesPaginadas = computed(() => {
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.filteredPurchaseOrders().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoPagina = computed(() => {
    const total = this.filteredPurchaseOrders().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.loadData();
  }

  // Cargo las órdenes de compra y el catálogo de locales
  protected async loadData(): Promise<void> {
    try {
      const [orders, branches] = await Promise.all([
        this.comprasService.listar(),
        this.configService.listarLocales(),
      ]);
      this.purchaseOrders.set(orders);
      this.branches.set(branches);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de órdenes de compra.'));
    }
  }

  // Cambio el filtro de local y reinicio la tabla a la página 1
  protected selectBranch(value: string): void {
    this.appContext.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
    this.paginaActual.set(1);
  }

  // Navego a la página indicada dentro del rango disponible
  protected irAPagina(pagina: number): void {
    this.paginaActual.set(Math.max(1, Math.min(pagina, this.totalPaginas())));
  }
}
