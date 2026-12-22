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
import { SupplierRecord } from '../../models/proveedor.model';
import { ProveedoresService } from '../../services/proveedores.service';

// Página de listado del módulo Proveedores: solo filtros, tabla paginada, vista de detalle, estado y eliminación
@Component({
  selector: 'app-lista-proveedores-page',
  imports: [
    FormsModule,
    RouterLink,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    PaginadorComponent,
    DialogoConfirmarComponent,
    DialogoDetalleComponent,
  ],
  templateUrl: './lista-proveedores.page.html',
})
export class ListaProveedoresPage {
  private readonly proveedoresService = inject(ProveedoresService);
  private readonly notificacion = inject(NotificacionService);
  private readonly deleteDialogRef = viewChild(DialogoConfirmarComponent);
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  readonly pageSize = 10;

  protected readonly suppliers = signal<SupplierRecord[]>([]);
  protected readonly pendingDelete = signal<SupplierRecord | null>(null);
  protected readonly registroDetalle = signal<SupplierRecord | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const s = this.registroDetalle();
    if (!s) return [];
    return [
      { etiqueta: 'Documento', valor: `${s.tipoDocumento ?? 'RUC'} ${s.ruc}` },
      { etiqueta: 'Contacto comercial', valor: s.contactoNombre || '—' },
      { etiqueta: 'Teléfono contacto', valor: s.contactoTelefono || '—' },
      { etiqueta: 'Correo electrónico', valor: s.correo || '—' },
      { etiqueta: 'Distrito', valor: s.distrito || '—' },
      { etiqueta: 'Dirección', valor: s.direccion || '—' },
    ];
  });
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly distritoFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableDistricts = computed(() =>
    Array.from(new Set(this.suppliers().map((s) => s.distrito).filter(Boolean))).sort(),
  );

  protected readonly filteredSuppliers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const dist = this.distritoFilter();
    const st = this.statusFilter();

    return this.suppliers().filter((s) => {
      if (st !== 'ALL' && s.estado !== st) return false;
      if (dist !== 'ALL' && s.distrito !== dist) return false;
      if (!q) return true;
      return (
        s.razonSocial.toLowerCase().includes(q) ||
        s.ruc.toLowerCase().includes(q) ||
        s.contactoNombre.toLowerCase().includes(q) ||
        s.codigoProveedor.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredSuppliers().length / this.pageSize)),
  );

  protected readonly pagedSuppliers = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredSuppliers().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredSuppliers().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarProveedores();
  }

  // Consulto los proveedores desde el backend .NET
  protected async cargarProveedores(): Promise<void> {
    try {
      this.suppliers.set(await this.proveedoresService.listar());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de proveedores.'));
    }
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onDistritoFilterChange(val: string): void {
    this.distritoFilter.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  // Cambio el estado activo/inactivo del proveedor
  protected async toggleStatus(s: SupplierRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = s.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.proveedoresService.cambiarEstado(s.idProveedor, nextStatus);
      await this.cargarProveedores();
      const mensaje = `Estado actualizado para ${s.razonSocial}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar el estado del proveedor.'));
    }
  }

  protected verDetalle(s: SupplierRecord): void {
    this.registroDetalle.set(s);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected confirmDelete(s: SupplierRecord): void {
    this.pendingDelete.set(s);
    setTimeout(() => this.deleteDialogRef()?.abrir(), 0);
  }

  protected closeDeleteDialog(): void {
    this.deleteDialogRef()?.cerrar();
    this.pendingDelete.set(null);
  }

  // Inactivo el proveedor confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.proveedoresService.eliminar(target.idProveedor);
      await this.cargarProveedores();
      this.closeDeleteDialog();
      const mensaje = `Proveedor ${target.razonSocial} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el proveedor.'));
    }
  }
}
