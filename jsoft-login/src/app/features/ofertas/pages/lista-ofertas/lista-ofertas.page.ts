import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { OfferRecord } from '../../models/oferta.model';
import { OfertasService } from '../../services/ofertas.service';

interface OfertaFormModel {
  nombreOferta: string;
  productoCodigo: string;
  productoNombre: string;
  porcentajeDescuento: number;
  cantidadMinima: number;
  fechaInicio: string;
  fechaFin: string;
}

const EMPTY_FORM: OfertaFormModel = {
  nombreOferta: '',
  productoCodigo: '',
  productoNombre: '',
  porcentajeDescuento: 5,
  cantidadMinima: 1,
  fechaInicio: '2026-12-01',
  fechaFin: '2026-12-31',
};

// Página tradicional del módulo Ofertas y Descuentos: llama directamente a OfertasService
@Component({
  selector: 'app-lista-ofertas-page',
  imports: [FormsModule],
  templateUrl: './lista-ofertas.page.html',
})
export class ListaOfertasPage {
  private readonly ofertasService = inject(OfertasService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly authService = inject(AuthService);
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly pageSize = 10;

  protected readonly offers = signal<OfferRecord[]>([]);
  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<OfertaFormModel>({ ...EMPTY_FORM });
  protected readonly pendingDelete = signal<OfferRecord | null>(null);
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
    void this.loadOffers();
  }

  protected async loadOffers(): Promise<void> {
    this.offers.set(await this.ofertasService.listar());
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

  protected openCreateForm(): void {
    this.editingId.set(null);
    this.form.set({ ...EMPTY_FORM });
    this.viewMode.set('form');
  }

  protected openEditForm(o: OfferRecord): void {
    this.editingId.set(o.idOferta);
    this.form.set({
      nombreOferta: o.nombreOferta,
      productoCodigo: o.productoCodigo,
      productoNombre: o.productoNombre,
      porcentajeDescuento: o.porcentajeDescuento,
      cantidadMinima: o.cantidadMinima,
      fechaInicio: o.fechaInicio,
      fechaFin: o.fechaFin,
    });
    this.viewMode.set('form');
  }

  protected patchForm<K extends keyof OfertaFormModel>(key: K, value: OfertaFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  protected cancelForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  // Guardo la oferta nueva o editada y muestro notificación al usuario
  protected async submitForm(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    const eraEdicion = Boolean(this.editingId());
    try {
      await this.ofertasService.guardar({
        idOferta: this.editingId() ?? undefined,
        codigoOferta: '',
        nombreOferta: f.nombreOferta.trim(),
        productoCodigo: f.productoCodigo.trim(),
        productoNombre: f.productoNombre.trim(),
        porcentajeDescuento: Number(f.porcentajeDescuento) || 5,
        cantidadMinima: Number(f.cantidadMinima) || 1,
        fechaInicio: f.fechaInicio || '2026-12-01',
        fechaFin: f.fechaFin || '2026-12-31',
        estado: 'ACT',
      });

      await this.loadOffers();
      const mensaje = eraEdicion
        ? `Oferta ${f.nombreOferta} actualizada.`
        : `Oferta ${f.nombreOferta} registrada.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.viewMode.set('list');
      this.editingId.set(null);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la oferta.'));
    }
  }

  // Cambio el estado activo/inactivo de la oferta seleccionada
  protected async toggleStatus(o: OfferRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = o.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.ofertasService.cambiarEstado(o.idOferta, nextStatus);
      await this.loadOffers();
      const mensaje = `Estado actualizado para ${o.nombreOferta}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar el estado de la oferta.'));
    }
  }

  protected confirmDelete(o: OfferRecord): void {
    this.pendingDelete.set(o);
    setTimeout(() => {
      const dlg = this.deleteDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeDeleteDialog(): void {
    const dlg = this.deleteDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.pendingDelete.set(null);
  }

  // Elimino la oferta confirmada desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.ofertasService.eliminar(target.idOferta);
      await this.loadOffers();
      this.closeDeleteDialog();
      const mensaje = `Oferta ${target.nombreOferta} eliminada.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar la oferta.'));
    }
  }
}
