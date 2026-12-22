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
import { OfferRecord } from '../../models/oferta.model';
import { OfertasService } from '../../services/ofertas.service';

// Página de listado del módulo Ofertas y Descuentos: solo filtros, tabla paginada, vista de detalle, estado y eliminación
@Component({
  selector: 'app-lista-ofertas-page',
  imports: [
    FormsModule,
    RouterLink,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    PaginadorComponent,
    DialogoConfirmarComponent,
    DialogoDetalleComponent,
  ],
  templateUrl: './lista-ofertas.page.html',
})
export class ListaOfertasPage {
  private readonly ofertasService = inject(OfertasService);
  private readonly notificacion = inject(NotificacionService);
  private readonly deleteDialogRef = viewChild(DialogoConfirmarComponent);
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  readonly pageSize = 10;

  protected readonly offers = signal<OfferRecord[]>([]);
  protected readonly pendingDelete = signal<OfferRecord | null>(null);
  protected readonly registroDetalle = signal<OfferRecord | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const o = this.registroDetalle();
    if (!o) return [];
    return [
      { etiqueta: 'Producto aplicable', valor: `${o.productoNombre} (${o.productoCodigo})` },
      { etiqueta: 'Descuento', valor: `-${o.porcentajeDescuento}%` },
      { etiqueta: 'Cantidad mínima', valor: `${o.cantidadMinima} unidad(es)` },
      { etiqueta: 'Vigencia', valor: `${o.fechaInicio} → ${o.fechaFin}` },
    ];
  });
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly skuFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableSkus = computed(() =>
    Array.from(new Set(this.offers().map((o) => o.productoCodigo).filter(Boolean))).sort(),
  );

  protected readonly filteredOffers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sku = this.skuFilter();
    const st = this.statusFilter();

    return this.offers().filter((o) => {
      if (st !== 'ALL' && o.estado !== st) return false;
      if (sku !== 'ALL' && o.productoCodigo !== sku) return false;
      if (!q) return true;
      return (
        o.nombreOferta.toLowerCase().includes(q) ||
        o.productoCodigo.toLowerCase().includes(q) ||
        o.productoNombre.toLowerCase().includes(q) ||
        o.codigoOferta.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredOffers().length / this.pageSize)),
  );

  protected readonly pagedOffers = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredOffers().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredOffers().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarOfertas();
  }

  // Consulto las ofertas y campañas desde el backend .NET
  protected async cargarOfertas(): Promise<void> {
    try {
      this.offers.set(await this.ofertasService.listar());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de ofertas.'));
    }
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onSkuFilterChange(val: string): void {
    this.skuFilter.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  // Cambio el estado activo/inactivo de la oferta seleccionada
  protected async toggleStatus(o: OfferRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = o.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.ofertasService.cambiarEstado(o.idOferta, nextStatus);
      await this.cargarOfertas();
      const mensaje = `Estado actualizado para ${o.nombreOferta}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar el estado de la oferta.'));
    }
  }

  protected verDetalle(o: OfferRecord): void {
    this.registroDetalle.set(o);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected confirmDelete(o: OfferRecord): void {
    this.pendingDelete.set(o);
    setTimeout(() => this.deleteDialogRef()?.abrir(), 0);
  }

  protected closeDeleteDialog(): void {
    this.deleteDialogRef()?.cerrar();
    this.pendingDelete.set(null);
  }

  // Inactivo la oferta confirmada desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.ofertasService.eliminar(target.idOferta);
      await this.cargarOfertas();
      this.closeDeleteDialog();
      const mensaje = `Oferta ${target.nombreOferta} eliminada.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar la oferta.'));
    }
  }
}
