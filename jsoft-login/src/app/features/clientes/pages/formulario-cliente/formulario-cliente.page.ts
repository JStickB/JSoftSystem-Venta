import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PieAuditoriaComponent } from '../../../../shared/components/pie-auditoria/pie-auditoria.component';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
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

const FORMULARIO_VACIO: ClienteFormModel = {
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

// Página dedicada de creación y edición de clientes (/clientes/nuevo y /clientes/editar/:id)
@Component({
  selector: 'app-formulario-cliente-page',
  imports: [FormsModule, RouterLink, PieAuditoriaComponent],
  templateUrl: './formulario-cliente.page.html',
})
export class FormularioClientePage {
  private readonly clientesService = inject(ClientesService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly idEdicion = signal<string | null>(null);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly form = signal<ClienteFormModel>({ ...FORMULARIO_VACIO });
  protected readonly guardando = signal(false);

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.idEdicion.set(idParam);
    void this.cargarFormulario(idParam);
  }

  // Cargo el catálogo de Ubigeos y, si estamos editando, recupero el cliente por su ID
  private async cargarFormulario(idCliente: string | null): Promise<void> {
    try {
      const ubigeos = await this.configuracionService.listarUbigeos();
      this.ubigeos.set(ubigeos);
      const idDistritoInicial = ubigeos[0]?.idDistrito ?? 1;

      if (!idCliente) {
        this.form.set({ ...FORMULARIO_VACIO, idDistrito: idDistritoInicial });
        return;
      }

      const c = await this.clientesService.obtenerPorId(idCliente);
      if (!c) {
        this.notificacion.mostrarAviso('No se encontró el cliente solicitado.');
        void this.router.navigateByUrl('/clientes');
        return;
      }

      const ubigeoEncontrado =
        ubigeos.find((u) => u.idDistrito === c.idDistrito) ??
        ubigeos.find((u) => u.etiqueta.toLowerCase() === (c.distrito || '').toLowerCase());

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
        idDistrito: ubigeoEncontrado?.idDistrito ?? c.idDistrito ?? idDistritoInicial,
        direccion: c.direccion || '',
        fechaNacimiento: c.fechaNacimiento || '',
        sexo: c.sexo || '',
        profesion: c.profesion || '',
        cargo: c.cargo || '',
        nombreContacto: c.nombreContacto || '',
        telefono: c.telefono || '',
        direccionContacto: c.direccionContacto || '',
      });
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el formulario de cliente.'));
    }
  }

  // Actualizo un campo puntual del formulario reactivo
  protected actualizarCampo<K extends keyof ClienteFormModel>(key: K, value: ClienteFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el cliente en SQL Server y regreso al listado
  protected async guardarCliente(event: Event): Promise<void> {
    event.preventDefault();
    if (this.guardando()) return;

    const f = this.form();
    const nombreCompleto = [f.primerNombre, f.segundoNombre, f.primerApellido, f.segundoApellido]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ');
    const razonSocial = f.tipoPersona === 'NAT' ? nombreCompleto || f.razonSocial.trim() : f.razonSocial.trim();
    const ubigeoSel = this.ubigeos().find((u) => u.idDistrito === Number(f.idDistrito));
    const eraEdicion = Boolean(this.idEdicion());

    this.guardando.set(true);
    try {
      await this.clientesService.guardar({
        idCliente: this.idEdicion() ?? undefined,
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

      this.notificacion.mostrarExito(
        eraEdicion ? `Cliente ${razonSocial} actualizado.` : `Cliente ${razonSocial} registrado.`,
      );
      await this.router.navigateByUrl('/clientes');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el cliente.'));
    } finally {
      this.guardando.set(false);
    }
  }
}
