import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
import { CustomerRecord } from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes.service';

interface ClienteFormModel {
  tipoPersona: 'NAT' | 'JUR';
  tipoDocumento: 'DNI' | 'RUC' | 'CE';
  numeroDocumento: string;
  razonSocial: string;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  correo: string;
  idDistrito: number;
  direccion: string;
  fechaNacimiento: string;
  sexo: '' | 'M' | 'F';
  profesion: string;
  cargo: string;
  nombreContacto: string;
  telefono: string;
  direccionContacto: string;
}

const EMPTY_FORM: ClienteFormModel = {
  tipoPersona: 'JUR',
  tipoDocumento: 'RUC',
  numeroDocumento: '',
  razonSocial: '',
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  correo: '',
  idDistrito: 1,
  direccion: '',
  fechaNacimiento: '',
  sexo: '',
  profesion: '',
  cargo: '',
  nombreContacto: '',
  telefono: '',
  direccionContacto: '',
};

// Página tradicional del módulo Clientes: llama directamente a ClientesService
@Component({
  selector: 'app-lista-clientes-page',
  imports: [FormsModule],
  templateUrl: './lista-clientes.page.html',
})
export class ListaClientesPage {
  private readonly clientesService = inject(ClientesService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly authService = inject(AuthService);
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly pageSize = 10;

  protected readonly customers = signal<CustomerRecord[]>([]);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<ClienteFormModel>({ ...EMPTY_FORM });
  protected readonly pendingDelete = signal<CustomerRecord | null>(null);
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
    void this.cargarDatosIniciales();
  }

  // Cargo el listado de clientes junto con el catálogo de distritos (Ubigeo)
  protected async cargarDatosIniciales(): Promise<void> {
    try {
      const [clientes, ubigeos] = await Promise.all([
        this.clientesService.listar(),
        this.configuracionService.listarUbigeos(),
      ]);
      this.customers.set(clientes);
      this.ubigeos.set(ubigeos);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el listado de clientes.'));
    }
  }

  // Recargo únicamente la tabla de clientes después de guardar, cambiar estado o eliminar
  protected async loadCustomers(): Promise<void> {
    this.customers.set(await this.clientesService.listar());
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

  // Abro el formulario limpio para registrar un cliente nuevo
  protected openCreateForm(): void {
    const idDistritoInicial = this.ubigeos()[0]?.idDistrito ?? 1;
    this.editingId.set(null);
    this.form.set({ ...EMPTY_FORM, idDistrito: idDistritoInicial });
    this.viewMode.set('form');
  }

  // Cargo los datos del cliente seleccionado en el formulario de edición
  protected openEditForm(c: CustomerRecord): void {
    const ubigeoEncontrado =
      this.ubigeos().find((u) => u.idDistrito === c.idDistrito) ??
      this.ubigeos().find((u) => u.etiqueta.toLowerCase() === (c.distrito || '').toLowerCase());

    this.editingId.set(c.idCliente);
    this.form.set({
      tipoPersona: c.tipoPersona,
      tipoDocumento: c.tipoDocumento ?? (c.tipoPersona === 'JUR' ? 'RUC' : 'DNI'),
      numeroDocumento: c.numeroDocumento,
      razonSocial: c.razonSocial,
      primerNombre: c.primerNombre || '',
      segundoNombre: c.segundoNombre || '',
      primerApellido: c.primerApellido || '',
      segundoApellido: c.segundoApellido || '',
      correo: c.correo || '',
      idDistrito: ubigeoEncontrado?.idDistrito ?? c.idDistrito ?? this.ubigeos()[0]?.idDistrito ?? 1,
      direccion: c.direccion || '',
      fechaNacimiento: c.fechaNacimiento || '',
      sexo: c.sexo || '',
      profesion: c.profesion || '',
      cargo: c.cargo || '',
      nombreContacto: c.nombreContacto || '',
      telefono: c.telefono || '',
      direccionContacto: c.direccionContacto || '',
    });
    this.viewMode.set('form');
  }

  protected patchForm<K extends keyof ClienteFormModel>(key: K, value: ClienteFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  protected cancelForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  // Envío el cliente nuevo o editado al servicio y muestro notificación del resultado
  protected async submitForm(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    const fullName = [f.primerNombre, f.segundoNombre, f.primerApellido, f.segundoApellido]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ');
    const razonSocial = f.tipoPersona === 'NAT' ? fullName || f.razonSocial.trim() : f.razonSocial.trim();
    const ubigeoSel = this.ubigeos().find((u) => u.idDistrito === Number(f.idDistrito));
    const eraEdicion = Boolean(this.editingId());

    try {
      await this.clientesService.guardar({
        idCliente: this.editingId() ?? undefined,
        codigoCliente: '',
        tipoPersona: f.tipoPersona,
        tipoDocumento: f.tipoDocumento,
        numeroDocumento: f.numeroDocumento.trim(),
        primerNombre: f.primerNombre.trim(),
        segundoNombre: f.segundoNombre.trim(),
        primerApellido: f.primerApellido.trim(),
        segundoApellido: f.segundoApellido.trim(),
        razonSocial,
        fechaNacimiento: f.fechaNacimiento,
        sexo: f.sexo,
        profesion: f.profesion.trim(),
        cargo: f.cargo.trim(),
        nombreContacto: f.nombreContacto.trim(),
        telefono: f.telefono.trim(),
        direccion: f.direccion.trim(),
        direccionContacto: f.direccionContacto.trim(),
        idDistrito: Number(f.idDistrito) || 1,
        distrito: ubigeoSel?.etiqueta || 'Miraflores, Lima',
        correo: f.correo.trim(),
      });

      await this.loadCustomers();
      const mensaje = eraEdicion ? `Cliente ${razonSocial} actualizado.` : `Cliente ${razonSocial} registrado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.viewMode.set('list');
      this.editingId.set(null);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el cliente.'));
    }
  }

  // Activo o inactivo el cliente seleccionado en base de datos
  protected async toggleStatus(c: CustomerRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = (c.estado ?? 'ACT') === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.clientesService.cambiarEstado(c.idCliente, nextStatus);
      await this.loadCustomers();
      const mensaje = `Estado actualizado para ${c.razonSocial}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del cliente.'));
    }
  }

  protected confirmDelete(c: CustomerRecord): void {
    this.pendingDelete.set(c);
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

  // Elimino el cliente confirmado desde el diálogo modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.clientesService.eliminar(target.idCliente);
      await this.loadCustomers();
      this.closeDeleteDialog();
      const mensaje = `Cliente ${target.razonSocial} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el cliente.'));
    }
  }
}
