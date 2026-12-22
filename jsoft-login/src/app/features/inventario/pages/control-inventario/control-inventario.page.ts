import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { AppContextService } from '../../../../core/services/app-context.service';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { ProductInventoryItem } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { KardexMovement } from '../../models/inventario.model';
import { InventarioService } from '../../services/inventario.service';

// Página del módulo Inventario y Kardex: llama directamente a InventarioService y ProductosService
@Component({
  selector: 'app-control-inventario-page',
  imports: [CurrencyPipe, FormsModule, RouterLink, PaginadorComponent],
  templateUrl: './control-inventario.page.html',
})
export class ControlInventarioPage {
  protected readonly appContext = inject(AppContextService);
  private readonly inventarioService = inject(InventarioService);
  private readonly productosService = inject(ProductosService);
  private readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly tamanoPagina = 10;

  protected readonly products = signal<ProductInventoryItem[]>([]);
  protected readonly kardex = signal<KardexMovement[]>([]);
  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly liveAnnouncement = signal('');

  protected readonly paginaStock = signal(1);
  protected readonly paginaKardex = signal(1);

  protected readonly filteredProducts = computed(() => {
    const loc = this.appContext.selectedLocalId();
    return this.products().filter((p) => loc === 'all' || p.idLocal === loc);
  });

  // Calculo paginación de 10 filas para la tabla de existencias (Stock)
  protected readonly totalPaginasStock = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.tamanoPagina)),
  );

  protected readonly productosPaginados = computed(() => {
    const pagina = Math.min(this.paginaStock(), this.totalPaginasStock());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.filteredProducts().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoStock = computed(() => {
    const total = this.filteredProducts().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaStock(), this.totalPaginasStock());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  protected readonly filteredKardex = computed(() => {
    const loc = this.appContext.selectedLocalId();
    return this.kardex().filter((k) => loc === 'all' || k.idLocal === loc);
  });

  // Calculo paginación de 10 filas para la tabla de movimientos de Kardex
  protected readonly totalPaginasKardex = computed(() =>
    Math.max(1, Math.ceil(this.filteredKardex().length / this.tamanoPagina)),
  );

  protected readonly kardexPaginado = computed(() => {
    const pagina = Math.min(this.paginaKardex(), this.totalPaginasKardex());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.filteredKardex().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoKardex = computed(() => {
    const total = this.filteredKardex().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaKardex(), this.totalPaginasKardex());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.loadData();
  }

  // Cargo existencias, movimientos de Kardex y locales comerciales
  protected async loadData(): Promise<void> {
    try {
      const [products, kardex, branches] = await Promise.all([
        this.productosService.listar(),
        this.inventarioService.listarKardex(),
        this.configService.listarLocales(),
      ]);
      this.products.set(products);
      this.kardex.set(kardex);
      this.branches.set(branches);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el inventario y Kardex.'));
    }
  }

  // Cambio el filtro de local y reinicio ambas paginaciones a la página 1
  protected selectBranch(value: string): void {
    this.appContext.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
    this.paginaStock.set(1);
    this.paginaKardex.set(1);
  }

  // Navego a una página específica de la tabla de stock
  protected irAPaginaStock(pagina: number): void {
    this.paginaStock.set(Math.max(1, Math.min(pagina, this.totalPaginasStock())));
  }

  // Navego a una página específica de la tabla de Kardex
  protected irAPaginaKardex(pagina: number): void {
    this.paginaKardex.set(Math.max(1, Math.min(pagina, this.totalPaginasKardex())));
  }

  protected sellProduct(idProducto: string): void {
    this.appContext.preselectedProductForSale.set(idProducto);
    void this.router.navigateByUrl('/ventas/nueva-venta');
  }

  // Registro una reposición rápida de 8 unidades en Kardex y notifico el resultado
  protected async restock(prod: ProductInventoryItem): Promise<void> {
    try {
      await this.inventarioService.registrarReposicion(prod, 8);
      await this.loadData();
      const mensaje = `Reposición de 8 unidades registrada en Kardex para ${prod.descProducto}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo registrar la reposición en Kardex.'));
    }
  }
}
