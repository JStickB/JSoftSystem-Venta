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
import { CustomerRecord } from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes.service';

// Página de listado del módulo Clientes: solo filtros, tabla paginada, vista de detalle, cambio de estado y eliminación
@Component({
  selector: 'app-lista-clientes-page',
  imports: [
    FormsModule,
    RouterLink,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    PaginadorComponent,
    DialogoConfirmarComponent,
    DialogoDetalleComponent,
  ],
  templateUrl: './lista-clientes.page.html',
})
export class ListaClientesPage {
  private readonly clientesService = inject(ClientesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly deleteDialogRef = viewChild(DialogoConfirmarComponent);
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  readonly pageSize = 10;

  protected readonly customers = signal<CustomerRecord[]>([]);
  protected readonly pendingDelete = signal<CustomerRecord | null>(null);
  protected readonly registroDetalle = signal<CustomerRecord | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const c = this.registroDetalle();
    if (!c) return [];
    return [
      { etiqueta: 'Tipo persona', valor: c.tipoPersona === 'JUR' ? 'Persona Jurídica' : 'Persona Natural' },
      { etiqueta: 'Documento', valor: `${c.tipoDocumento ?? (c.tipoPersona === 'JUR' ? 'RUC' : 'DNI')} ${c.numeroDocumento}` },
      { etiqueta: 'Correo electrónico', valor: c.correo || 'Sin correo' },
      { etiqueta: 'Teléfono', valor: c.telefono || '—' },
      { etiqueta: 'Distrito', valor: c.distrito || '—' },
      { etiqueta: 'Dirección', valor: c.direccion || '—' },
    ];
  });
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly tipoPersonaFilter = signal<'ALL' | 'JUR' | 'NAT'>('ALL');
  protected readonly distritoFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableDistricts = computed(() =>
    Array.from(new Set(this.customers().map((c) => c.distrito).filter(Boolean))).sort(),
  );

  protected readonly filteredCustomers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tipo = this.tipoPersonaFilter();
    const dist = this.distritoFilter();
    const st = this.statusFilter();

    return this.customers().filter((c) => {
      const estado = c.estado ?? 'ACT';
      if (st !== 'ALL' && estado !== st) return false;
      if (tipo !== 'ALL' && c.tipoPersona !== tipo) return false;
      if (dist !== 'ALL' && c.distrito !== dist) return false;
      if (!q) return true;
      return (
        c.razonSocial.toLowerCase().includes(q) ||
        c.numeroDocumento.toLowerCase().includes(q) ||
        c.codigoCliente.toLowerCase().includes(q) ||
        (c.correo || '').toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredCustomers().length / this.pageSize)),
  );

  protected readonly pagedCustomers = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredCustomers().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredCustomers().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarClientes();
  }

  // Consulto la lista de clientes desde el backend .NET
  protected async cargarClientes(): Promise<void> {
    try {
      this.customers.set(await this.clientesService.listar());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de clientes.'));
    }
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onTipoPersonaFilterChange(val: 'ALL' | 'JUR' | 'NAT'): void {
    this.tipoPersonaFilter.set(val);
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

  // Activo o inactivo el cliente seleccionado en base de datos
  protected async toggleStatus(c: CustomerRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = (c.estado ?? 'ACT') === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.clientesService.cambiarEstado(c.idCliente, nextStatus);
      await this.cargarClientes();
      const mensaje = `Estado actualizado para ${c.razonSocial}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del cliente.'));
    }
  }

  protected verDetalle(c: CustomerRecord): void {
    this.registroDetalle.set(c);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected confirmDelete(c: CustomerRecord): void {
    this.pendingDelete.set(c);
    setTimeout(() => this.deleteDialogRef()?.abrir(), 0);
  }

  protected closeDeleteDialog(): void {
    this.deleteDialogRef()?.cerrar();
    this.pendingDelete.set(null);
  }

  // Inactivo el cliente confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.clientesService.eliminar(target.idCliente);
      await this.cargarClientes();
      this.closeDeleteDialog();
      const mensaje = `Cliente ${target.razonSocial} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el cliente.'));
    }
  }
}
