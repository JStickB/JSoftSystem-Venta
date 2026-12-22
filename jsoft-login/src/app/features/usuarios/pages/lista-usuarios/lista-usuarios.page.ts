import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
import { SystemUserRecord } from '../../models/usuario.model';
import { OpcionPerfilRbac, UsuariosService } from '../../services/usuarios.service';

interface UsuarioFormModel {
  tipoDocumento: 'DNI' | 'CE';
  documento: string;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  correo: string;
  telefono: string;
  idDistrito: number;
  direccion: string;
  codigo: string;
  profesion: string;
  tipoSanguineo: string;
  idPerfil: number;
  idLocal: number;
}

const EMPTY_FORM: UsuarioFormModel = {
  tipoDocumento: 'DNI',
  documento: '',
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  correo: '',
  telefono: '',
  idDistrito: 1,
  direccion: '',
  codigo: '',
  profesion: '',
  tipoSanguineo: '',
  idPerfil: 2,
  idLocal: 1,
};

// Página tradicional del módulo Usuarios y Perfiles: llama directamente a UsuariosService
@Component({
  selector: 'app-lista-usuarios-page',
  imports: [FormsModule],
  templateUrl: './lista-usuarios.page.html',
})
export class ListaUsuariosPage {
  private readonly usuariosService = inject(UsuariosService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly authService = inject(AuthService);
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly pageSize = 10;

  protected readonly users = signal<SystemUserRecord[]>([]);
  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly perfiles = signal<OpcionPerfilRbac[]>([]);
  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<UsuarioFormModel>({ ...EMPTY_FORM });
  protected readonly pendingDelete = signal<SystemUserRecord | null>(null);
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
    void this.loadData();
  }

  // Cargo usuarios junto con los catálogos de locales, distritos (Ubigeo) y perfiles RBAC
  protected async loadData(): Promise<void> {
    try {
      const [users, branches, ubigeos, perfiles] = await Promise.all([
        this.usuariosService.listar(),
        this.configuracionService.listarLocales(),
        this.configuracionService.listarUbigeos(),
        this.usuariosService.listarPerfiles(),
      ]);
      this.users.set(users);
      this.branches.set(branches);
      this.ubigeos.set(ubigeos);
      this.perfiles.set(perfiles);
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

  // Abro el formulario limpio seleccionando los primeros valores válidos de cada catálogo
  protected openCreateForm(): void {
    const idLocalInicial = this.branches()[0]?.idLocal ?? 1;
    const idDistritoInicial = this.ubigeos()[0]?.idDistrito ?? 1;
    const idPerfilInicial = this.perfiles()[1]?.idPerfil ?? this.perfiles()[0]?.idPerfil ?? 1;
    this.editingId.set(null);
    this.form.set({
      ...EMPTY_FORM,
      idDistrito: idDistritoInicial,
      idPerfil: idPerfilInicial,
      idLocal: idLocalInicial,
    });
    this.viewMode.set('form');
  }

  // Cargo los datos del usuario seleccionado vinculando sus IDs de distrito, perfil RBAC y local
  protected openEditForm(u: SystemUserRecord): void {
    const ubigeoEncontrado =
      this.ubigeos().find((ub) => ub.idDistrito === u.idDistrito) ??
      this.ubigeos().find((ub) => ub.etiqueta.toLowerCase() === (u.distrito || '').toLowerCase());
    const perfilEncontrado =
      this.perfiles().find((p) => p.idPerfil === u.idPerfil) ??
      this.perfiles().find((p) => p.descPerfil.toLowerCase() === (u.perfil || '').toLowerCase());
    const localEncontrado =
      this.branches().find((b) => b.idLocal === u.idLocal) ??
      this.branches().find((b) => b.descLocal.toLowerCase() === (u.local || '').toLowerCase());

    this.editingId.set(u.idUsuario);
    this.form.set({
      tipoDocumento: u.tipoDocumento ?? 'DNI',
      documento: u.documento,
      primerNombre: u.primerNombre || '',
      segundoNombre: u.segundoNombre || '',
      primerApellido: u.primerApellido || '',
      segundoApellido: u.segundoApellido || '',
      correo: u.correo,
      telefono: u.telefono,
      idDistrito: ubigeoEncontrado?.idDistrito ?? u.idDistrito ?? this.ubigeos()[0]?.idDistrito ?? 1,
      direccion: u.direccion || '',
      codigo: u.codigo,
      profesion: u.profesion || '',
      tipoSanguineo: u.tipoSanguineo || '',
      idPerfil: perfilEncontrado?.idPerfil ?? u.idPerfil ?? this.perfiles()[0]?.idPerfil ?? 1,
      idLocal: localEncontrado?.idLocal ?? u.idLocal ?? this.branches()[0]?.idLocal ?? 1,
    });
    this.viewMode.set('form');
  }

  protected patchForm<K extends keyof UsuarioFormModel>(key: K, value: UsuarioFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  protected cancelForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  // Guardo el usuario nuevo o editado enviando los IDs reales de distrito, perfil y local
  protected async submitForm(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    const fullName = [f.primerNombre, f.segundoNombre, f.primerApellido, f.segundoApellido]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ');
    const ubigeoSel = this.ubigeos().find((ub) => ub.idDistrito === Number(f.idDistrito));
    const perfilSel = this.perfiles().find((p) => p.idPerfil === Number(f.idPerfil));
    const localSel = this.branches().find((b) => b.idLocal === Number(f.idLocal));
    const eraEdicion = Boolean(this.editingId());

    try {
      await this.usuariosService.guardar({
        idUsuario: this.editingId() ?? undefined,
        codigo: f.codigo.trim().toUpperCase(),
        primerNombre: f.primerNombre.trim(),
        segundoNombre: f.segundoNombre.trim(),
        primerApellido: f.primerApellido.trim(),
        segundoApellido: f.segundoApellido.trim(),
        nombre: fullName || f.codigo.trim(),
        tipoDocumento: f.tipoDocumento,
        documento: f.documento.trim(),
        correo: f.correo.trim(),
        telefono: f.telefono.trim(),
        idDistrito: Number(f.idDistrito) || 1,
        distrito: ubigeoSel?.etiqueta || 'Miraflores, Lima',
        direccion: f.direccion.trim(),
        profesion: f.profesion.trim(),
        tipoSanguineo: f.tipoSanguineo.trim(),
        idPerfil: Number(f.idPerfil) || 1,
        perfil: perfilSel?.descPerfil || 'Cajero / Vendedor de Tienda',
        idLocal: Number(f.idLocal) || 1,
        local: localSel?.descLocal || 'Sede Central Miraflores',
        estado: 'ACT',
      });

      await this.loadData();
      const mensaje = eraEdicion
        ? `Usuario ${fullName || f.codigo} actualizado.`
        : `Usuario ${fullName || f.codigo} registrado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.viewMode.set('list');
      this.editingId.set(null);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el usuario.'));
    }
  }

  // Cambio el estado activo/inactivo del usuario seleccionado
  protected async toggleStatus(u: SystemUserRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = u.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.usuariosService.cambiarEstado(u.idUsuario, nextStatus);
      await this.loadData();
      const mensaje = `Estado actualizado para ${u.nombre}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del usuario.'));
    }
  }

  protected confirmDelete(u: SystemUserRecord): void {
    this.pendingDelete.set(u);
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

  // Elimino el usuario confirmado desde el diálogo modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.usuariosService.eliminar(target.idUsuario);
      await this.loadData();
      this.closeDeleteDialog();
      const mensaje = `Usuario ${target.nombre} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el usuario.'));
    }
  }
}
