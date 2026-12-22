import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PieAuditoriaComponent } from '../../../../shared/components/pie-auditoria/pie-auditoria.component';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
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

const FORMULARIO_VACIO: ProveedorFormModel = {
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

// Página dedicada de creación y edición de proveedores (/proveedores/nuevo y /proveedores/editar/:id)
@Component({
  selector: 'app-formulario-proveedor-page',
  imports: [FormsModule, RouterLink, PieAuditoriaComponent],
  templateUrl: './formulario-proveedor.page.html',
})
export class FormularioProveedorPage {
  private readonly proveedoresService = inject(ProveedoresService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly idEdicion = signal<string | null>(null);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly form = signal<ProveedorFormModel>({ ...FORMULARIO_VACIO });
  protected readonly guardando = signal(false);

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.idEdicion.set(idParam);
    void this.cargarFormulario(idParam);
  }

  // Cargo el catálogo de Ubigeos y, si estamos editando, recupero el proveedor por su ID
  private async cargarFormulario(idProveedor: string | null): Promise<void> {
    try {
      const ubigeos = await this.configuracionService.listarUbigeos();
      this.ubigeos.set(ubigeos);
      const idDistritoInicial = ubigeos[0]?.idDistrito ?? 1;

      if (!idProveedor) {
        this.form.set({ ...FORMULARIO_VACIO, idDistrito: idDistritoInicial });
        return;
      }

      const s = await this.proveedoresService.obtenerPorId(idProveedor);
      if (!s) {
        this.notificacion.mostrarAviso('No se encontró el proveedor solicitado.');
        void this.router.navigateByUrl('/proveedores');
        return;
      }

      const ubigeoEncontrado =
        ubigeos.find((u) => u.idDistrito === s.idDistrito) ??
        ubigeos.find((u) => u.etiqueta.toLowerCase() === (s.distrito || '').toLowerCase());

      this.form.set({
        tipoPersona: s.tipoPersona ?? 'JUR',
        tipoDocumento: s.tipoDocumento ?? 'RUC',
        ruc: s.ruc,
        razonSocial: s.razonSocial,
        primerNombre: s.primerNombre || '',
        primerApellido: s.primerApellido || '',
        correo: s.correo,
        idDistrito: ubigeoEncontrado?.idDistrito ?? s.idDistrito ?? idDistritoInicial,
        direccion: s.direccion || '',
        contactoNombre: s.contactoNombre,
        contactoTelefono: s.contactoTelefono,
        contactoProfesion: s.contactoProfesion || '',
        contactoCargo: s.contactoCargo || '',
        contactoDireccion: s.contactoDireccion || '',
      });
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el formulario de proveedor.'));
    }
  }

  // Actualizo un campo puntual del formulario
  protected actualizarCampo<K extends keyof ProveedorFormModel>(key: K, value: ProveedorFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el proveedor en SQL Server y regreso al listado
  protected async guardarProveedor(event: Event): Promise<void> {
    event.preventDefault();
    if (this.guardando()) return;

    const f = this.form();
    const nombreNatural = [f.primerNombre, f.primerApellido].map((s) => s.trim()).filter(Boolean).join(' ');
    const razonSocial = f.tipoPersona === 'NAT' ? nombreNatural || f.razonSocial.trim() : f.razonSocial.trim();
    const ubigeoSel = this.ubigeos().find((u) => u.idDistrito === Number(f.idDistrito));
    const eraEdicion = Boolean(this.idEdicion());

    this.guardando.set(true);
    try {
      await this.proveedoresService.guardar({
        idProveedor: this.idEdicion() ?? undefined,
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

      this.notificacion.mostrarExito(
        eraEdicion ? `Proveedor ${razonSocial} actualizado.` : `Proveedor ${razonSocial} registrado.`,
      );
      await this.router.navigateByUrl('/proveedores');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el proveedor.'));
    } finally {
      this.guardando.set(false);
    }
  }
}
