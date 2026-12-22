import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
import { SupplierRecord } from '../../models/proveedor.model';
import { ProveedoresService } from '../../services/proveedores.service';

interface ProveedorFormModel {
  tipoPersona: 'JUR' | 'NAT';
  tipoDocumento: 'RUC' | 'DNI';
  ruc: string;
  razonSocial: string;
  primerNombre: string;
  primerApellido: string;
  correo: string;
  idDistrito: number;
  direccion: string;
  contactoNombre: string;
  contactoTelefono: string;
  contactoProfesion: string;
  contactoCargo: string;
  contactoDireccion: string;
}

const EMPTY_FORM: ProveedorFormModel = {
  tipoPersona: 'JUR',
  tipoDocumento: 'RUC',
  ruc: '',
  razonSocial: '',
  primerNombre: '',
  primerApellido: '',
  correo: '',
  idDistrito: 1,
  direccion: '',
  contactoNombre: '',
  contactoTelefono: '',
  contactoProfesion: '',
  contactoCargo: '',
  contactoDireccion: '',
};

// Página tradicional del módulo Proveedores: llama directamente a ProveedoresService
@Component({
  selector: 'app-lista-proveedores-page',
  imports: [FormsModule],
  templateUrl: './lista-proveedores.page.html',
})
export class ListaProveedoresPage {
  private readonly proveedoresService = inject(ProveedoresService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly authService = inject(AuthService);
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly pageSize = 10;

  protected readonly suppliers = signal<SupplierRecord[]>([]);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<ProveedorFormModel>({ ...EMPTY_FORM });
  protected readonly pendingDelete = signal<SupplierRecord | null>(null);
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
    void this.cargarDatosIniciales();
  }

  // Cargo el listado de proveedores junto con el catálogo de distritos (Ubigeo)
  protected async cargarDatosIniciales(): Promise<void> {
    try {
      const [proveedores, ubigeos] = await Promise.all([
        this.proveedoresService.listar(),
        this.configuracionService.listarUbigeos(),
      ]);
      this.suppliers.set(proveedores);
      this.ubigeos.set(ubigeos);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de proveedores.'));
    }
  }

  // Recargo únicamente los proveedores después de guardar, cambiar estado o eliminar
  protected async loadSuppliers(): Promise<void> {
    this.suppliers.set(await this.proveedoresService.listar());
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

  // Abro el formulario limpio para registrar un proveedor nuevo
  protected openCreateForm(): void {
    const idDistritoInicial = this.ubigeos()[0]?.idDistrito ?? 1;
    this.editingId.set(null);
    this.form.set({ ...EMPTY_FORM, idDistrito: idDistritoInicial });
    this.viewMode.set('form');
  }

  // Cargo los datos del proveedor seleccionado en el formulario de edición
  protected openEditForm(s: SupplierRecord): void {
    const ubigeoEncontrado =
      this.ubigeos().find((u) => u.idDistrito === s.idDistrito) ??
      this.ubigeos().find((u) => u.etiqueta.toLowerCase() === (s.distrito || '').toLowerCase());

    this.editingId.set(s.idProveedor);
    this.form.set({
      tipoPersona: s.tipoPersona ?? 'JUR',
      tipoDocumento: s.tipoDocumento ?? 'RUC',
      ruc: s.ruc,
      razonSocial: s.razonSocial,
      primerNombre: s.primerNombre || '',
      primerApellido: s.primerApellido || '',
      correo: s.correo,
      idDistrito: ubigeoEncontrado?.idDistrito ?? s.idDistrito ?? this.ubigeos()[0]?.idDistrito ?? 1,
      direccion: s.direccion || '',
      contactoNombre: s.contactoNombre,
      contactoTelefono: s.contactoTelefono,
      contactoProfesion: s.contactoProfesion || '',
      contactoCargo: s.contactoCargo || '',
      contactoDireccion: s.contactoDireccion || '',
    });
    this.viewMode.set('form');
  }

  protected patchForm<K extends keyof ProveedorFormModel>(key: K, value: ProveedorFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  protected cancelForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  // Envío el proveedor nuevo o editado al servicio y muestro el resultado en una notificación
  protected async submitForm(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    const natName = [f.primerNombre, f.primerApellido].map((s) => s.trim()).filter(Boolean).join(' ');
    const razonSocial = f.tipoPersona === 'NAT' ? natName || f.razonSocial.trim() : f.razonSocial.trim();
    const ubigeoSel = this.ubigeos().find((u) => u.idDistrito === Number(f.idDistrito));
    const eraEdicion = Boolean(this.editingId());

    try {
      await this.proveedoresService.guardar({
        idProveedor: this.editingId() ?? undefined,
        codigoProveedor: '',
        tipoPersona: f.tipoPersona,
        tipoDocumento: f.tipoDocumento,
        ruc: f.ruc.trim(),
        razonSocial,
        primerNombre: f.primerNombre.trim(),
        primerApellido: f.primerApellido.trim(),
        contactoNombre: f.contactoNombre.trim(),
        contactoTelefono: f.contactoTelefono.trim(),
        contactoProfesion: f.contactoProfesion.trim(),
        contactoCargo: f.contactoCargo.trim(),
        contactoDireccion: f.contactoDireccion.trim(),
        correo: f.correo.trim(),
        direccion: f.direccion.trim(),
        idDistrito: Number(f.idDistrito) || 1,
        distrito: ubigeoSel?.etiqueta || 'San Isidro, Lima',
        estado: 'ACT',
      });

      await this.loadSuppliers();
      const mensaje = eraEdicion ? `Proveedor ${razonSocial} actualizado.` : `Proveedor ${razonSocial} registrado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.viewMode.set('list');
      this.editingId.set(null);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el proveedor.'));
    }
  }

  // Cambio el estado activo/inactivo del proveedor
  protected async toggleStatus(s: SupplierRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = s.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.proveedoresService.cambiarEstado(s.idProveedor, nextStatus);
      await this.loadSuppliers();
      const mensaje = `Estado actualizado para ${s.razonSocial}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar el estado del proveedor.'));
    }
  }

  protected confirmDelete(s: SupplierRecord): void {
    this.pendingDelete.set(s);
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

  // Elimino el proveedor confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.proveedoresService.eliminar(target.idProveedor);
      await this.loadSuppliers();
      this.closeDeleteDialog();
      const mensaje = `Proveedor ${target.razonSocial} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el proveedor.'));
    }
  }
}
