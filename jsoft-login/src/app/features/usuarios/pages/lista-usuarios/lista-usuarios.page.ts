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
import { SystemUserRecord } from '../../models/usuario.model';
import { UsuariosService } from '../../services/usuarios.service';

// Página de listado del módulo Usuarios y Perfiles: solo filtros, tabla paginada, vista de detalle, estado y eliminación
@Component({
  selector: 'app-lista-usuarios-page',
  imports: [
    FormsModule,
    RouterLink,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    PaginadorComponent,
    DialogoConfirmarComponent,
    DialogoDetalleComponent,
  ],
  templateUrl: './lista-usuarios.page.html',
})
export class ListaUsuariosPage {
  private readonly usuariosService = inject(UsuariosService);
  private readonly notificacion = inject(NotificacionService);
  private readonly deleteDialogRef = viewChild(DialogoConfirmarComponent);
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  readonly pageSize = 10;

  protected readonly users = signal<SystemUserRecord[]>([]);
  protected readonly pendingDelete = signal<SystemUserRecord | null>(null);
  protected readonly registroDetalle = signal<SystemUserRecord | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const u = this.registroDetalle();
    if (!u) return [];
    return [
      { etiqueta: 'Documento', valor: `${u.tipoDocumento ?? 'DNI'} ${u.documento}` },
      { etiqueta: 'Perfil RBAC', valor: u.perfil || '—' },
      { etiqueta: 'Local asignado', valor: u.local || '—' },
      { etiqueta: 'Correo electrónico', valor: u.correo || '—' },
      { etiqueta: 'Teléfono', valor: u.telefono || '—' },
      { etiqueta: 'Dirección', valor: u.direccion || '—' },
    ];
  });
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly roleFilter = signal('ALL');
  protected readonly localFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableRoles = computed(() =>
    Array.from(new Set(this.users().map((u) => u.perfil).filter(Boolean))).sort(),
  );

  protected readonly availableLocals = computed(() =>
    Array.from(new Set(this.users().map((u) => u.local).filter(Boolean))).sort(),
  );

  protected readonly filteredUsers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const role = this.roleFilter();
    const local = this.localFilter();
    const st = this.statusFilter();

    return this.users().filter((u) => {
      if (st !== 'ALL' && u.estado !== st) return false;
      if (role !== 'ALL' && u.perfil !== role) return false;
      if (local !== 'ALL' && u.local !== local) return false;
      if (!q) return true;
      return (
        u.nombre.toLowerCase().includes(q) ||
        u.codigo.toLowerCase().includes(q) ||
        u.documento.toLowerCase().includes(q) ||
        u.correo.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredUsers().length / this.pageSize)),
  );

  protected readonly pagedUsers = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredUsers().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredUsers().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarUsuarios();
  }

  // Consulto el listado de usuarios desde el backend .NET
  protected async cargarUsuarios(): Promise<void> {
    try {
      this.users.set(await this.usuariosService.listar());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de usuarios.'));
    }
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onRoleFilterChange(val: string): void {
    this.roleFilter.set(val);
    this.currentPage.set(1);
  }

  protected onLocalFilterChange(val: string): void {
    this.localFilter.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  // Cambio el estado activo/inactivo del usuario seleccionado
  protected async toggleStatus(u: SystemUserRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = u.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.usuariosService.cambiarEstado(u.idUsuario, nextStatus);
      await this.cargarUsuarios();
      const mensaje = `Estado actualizado para ${u.nombre}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del usuario.'));
    }
  }

  protected verDetalle(u: SystemUserRecord): void {
    this.registroDetalle.set(u);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected confirmDelete(u: SystemUserRecord): void {
    this.pendingDelete.set(u);
    setTimeout(() => this.deleteDialogRef()?.abrir(), 0);
  }

  protected closeDeleteDialog(): void {
    this.deleteDialogRef()?.cerrar();
    this.pendingDelete.set(null);
  }

  // Inactivo el usuario confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.usuariosService.eliminar(target.idUsuario);
      await this.cargarUsuarios();
      this.closeDeleteDialog();
      const mensaje = `Usuario ${target.nombre} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el usuario.'));
    }
  }
}
