import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { AccionesTablaComponent } from '../../../../shared/components/acciones-tabla/acciones-tabla.component';
import { AvatarInicialesComponent } from '../../../../shared/components/avatar-iniciales/avatar-iniciales.component';
import { DialogoConfirmarComponent } from '../../../../shared/components/dialogo-confirmar/dialogo-confirmar.component';
import {
  CampoDetalleRegistro,
  DialogoDetalleComponent,
} from '../../../../shared/components/dialogo-detalle/dialogo-detalle.component';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { ProductInventoryItem } from '../../models/producto.model';
import { ProductosService } from '../../services/productos.service';

// Página de listado del módulo Productos: solo filtros, tabla paginada, vista de detalle, estado y eliminación
@Component({
  selector: 'app-lista-productos-page',
  imports: [
    CurrencyPipe,
    FormsModule,
    RouterLink,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    PaginadorComponent,
    DialogoConfirmarComponent,
    DialogoDetalleComponent,
  ],
  templateUrl: './lista-productos.page.html',
})
export class ListaProductosPage {
  private readonly productosService = inject(ProductosService);
  private readonly notificacion = inject(NotificacionService);
  private readonly deleteDialogRef = viewChild(DialogoConfirmarComponent);
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  readonly pageSize = 10;

  protected readonly products = signal<ProductInventoryItem[]>([]);
  protected readonly pendingDelete = signal<ProductInventoryItem | null>(null);
  protected readonly registroDetalle = signal<ProductInventoryItem | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const p = this.registroDetalle();
    if (!p) return [];
    return [
      { etiqueta: 'Categoría / Marca', valor: `${p.categoriaPadre} · ${p.marca}` },
      { etiqueta: 'Unidad SUNAT (Cat. 03)', valor: `${p.unidadMedida} (${p.codigoUnidadSunat ?? 'NIU'})` },
      { etiqueta: 'Afectación IGV (Cat. 07)', valor: p.afectacionIgv ?? '10' },
      { etiqueta: 'Precio de venta', valor: `S/ ${p.precioVenta.toFixed(2)}` },
      { etiqueta: 'Precio de costo', valor: `S/ ${p.precioCosto.toFixed(2)}` },
      { etiqueta: 'Stock actual / mínimo', valor: `${p.stockActual} / Mín. ${p.stockMinimo}` },
      { etiqueta: 'Código de barras', valor: p.codigoBarra || '—' },
    ];
  });
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly categoryFilter = signal('ALL');
  protected readonly brandFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableCategories = computed(() =>
    Array.from(new Set(this.products().map((p) => p.categoriaPadre).filter(Boolean))).sort(),
  );

  protected readonly availableBrands = computed(() =>
    Array.from(new Set(this.products().map((p) => p.marca).filter(Boolean))).sort(),
  );

  protected readonly filteredProducts = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.categoryFilter();
    const brand = this.brandFilter();
    const st = this.statusFilter();

    return this.products().filter((p) => {
      const estado = p.estado ?? 'ACT';
      if (st !== 'ALL' && estado !== st) return false;
      if (cat !== 'ALL' && p.categoriaPadre !== cat) return false;
      if (brand !== 'ALL' && p.marca !== brand) return false;
      if (!q) return true;
      return (
        p.descProducto.toLowerCase().includes(q) ||
        p.codigoProducto.toLowerCase().includes(q) ||
        p.marca.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.pageSize)),
  );

  protected readonly pagedProducts = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredProducts().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredProducts().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarProductos();
  }

  // Consulto el catálogo de productos desde el backend .NET
  protected async cargarProductos(): Promise<void> {
    try {
      this.products.set(await this.productosService.listar());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el catálogo de productos.'));
    }
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onCategoryFilterChange(val: string): void {
    this.categoryFilter.set(val);
    this.currentPage.set(1);
  }

  protected onBrandFilterChange(val: string): void {
    this.brandFilter.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  // Activo o inactivo el producto seleccionado
  protected async toggleStatus(p: ProductInventoryItem): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = (p.estado ?? 'ACT') === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.productosService.cambiarEstado(p.idProducto, nextStatus);
      await this.cargarProductos();
      const mensaje = `Estado actualizado para ${p.descProducto}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del producto.'));
    }
  }

  protected verDetalle(p: ProductInventoryItem): void {
    this.registroDetalle.set(p);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected confirmDelete(p: ProductInventoryItem): void {
    this.pendingDelete.set(p);
    setTimeout(() => this.deleteDialogRef()?.abrir(), 0);
  }

  protected closeDeleteDialog(): void {
    this.deleteDialogRef()?.cerrar();
    this.pendingDelete.set(null);
  }

  // Inactivo el producto confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.productosService.eliminar(target.idProducto);
      await this.cargarProductos();
      this.closeDeleteDialog();
      const mensaje = `Producto ${target.descProducto} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el producto.'));
    }
  }
}
