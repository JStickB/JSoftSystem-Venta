import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PieAuditoriaComponent } from '../../../../shared/components/pie-auditoria/pie-auditoria.component';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService, OpcionUbigeo } from '../../../configuracion/services/configuracion.service';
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
  passwordInicial: string;
}

const FORMULARIO_VACIO: UsuarioFormModel = {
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
  passwordInicial: '',
};

// Página dedicada de creación y edición de usuarios (/usuarios/nuevo y /usuarios/editar/:id)
@Component({
  selector: 'app-formulario-usuario-page',
  imports: [FormsModule, RouterLink, PieAuditoriaComponent],
  templateUrl: './formulario-usuario.page.html',
})
export class FormularioUsuarioPage {
  private readonly usuariosService = inject(UsuariosService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly idEdicion = signal<string | null>(null);
  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly ubigeos = signal<OpcionUbigeo[]>([]);
  protected readonly perfiles = signal<OpcionPerfilRbac[]>([]);
  protected readonly form = signal<UsuarioFormModel>({ ...FORMULARIO_VACIO });
  protected readonly guardando = signal(false);
  protected readonly mostrarPassword = signal(false);

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.idEdicion.set(idParam);
    void this.cargarFormulario(idParam);
  }

  // Cargo los catálogos de locales, Ubigeos y perfiles RBAC; si estamos editando, recupero el usuario por ID
  private async cargarFormulario(idUsuario: string | null): Promise<void> {
    try {
      const [branches, ubigeos, perfiles] = await Promise.all([
        this.configuracionService.listarLocales(),
        this.configuracionService.listarUbigeos(),
        this.usuariosService.listarPerfiles(),
      ]);
      this.branches.set(branches);
      this.ubigeos.set(ubigeos);
      this.perfiles.set(perfiles);

      const idLocalInicial = branches[0]?.idLocal ?? 1;
      const idDistritoInicial = ubigeos[0]?.idDistrito ?? 1;
      const idPerfilInicial = perfiles[1]?.idPerfil ?? perfiles[0]?.idPerfil ?? 1;

      if (!idUsuario) {
        this.form.set({
          ...FORMULARIO_VACIO,
          idDistrito: idDistritoInicial,
          idPerfil: idPerfilInicial,
          idLocal: idLocalInicial,
        });
        return;
      }

      const u = await this.usuariosService.obtenerPorId(idUsuario);
      if (!u) {
        this.notificacion.mostrarAviso('No se encontró el usuario solicitado.');
        void this.router.navigateByUrl('/usuarios');
        return;
      }

      const ubigeoEncontrado =
        ubigeos.find((ub) => ub.idDistrito === u.idDistrito) ??
        ubigeos.find((ub) => ub.etiqueta.toLowerCase() === (u.distrito || '').toLowerCase());
      const perfilEncontrado =
        perfiles.find((p) => p.idPerfil === u.idPerfil) ??
        perfiles.find((p) => p.descPerfil.toLowerCase() === (u.perfil || '').toLowerCase());
      const localEncontrado =
        branches.find((b) => b.idLocal === u.idLocal) ??
        branches.find((b) => b.descLocal.toLowerCase() === (u.local || '').toLowerCase());

      this.form.set({
        tipoDocumento: u.tipoDocumento ?? 'DNI',
        documento: u.documento,
        primerNombre: u.primerNombre || '',
        segundoNombre: u.segundoNombre || '',
        primerApellido: u.primerApellido || '',
        segundoApellido: u.segundoApellido || '',
        correo: u.correo,
        telefono: u.telefono,
        idDistrito: ubigeoEncontrado?.idDistrito ?? u.idDistrito ?? idDistritoInicial,
        direccion: u.direccion || '',
        codigo: u.codigo,
        profesion: u.profesion || '',
        tipoSanguineo: u.tipoSanguineo || '',
        idPerfil: perfilEncontrado?.idPerfil ?? u.idPerfil ?? idPerfilInicial,
        idLocal: localEncontrado?.idLocal ?? u.idLocal ?? idLocalInicial,
        passwordInicial: '',
      });
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el formulario de usuario.'));
    }
  }

  // Actualizo un campo puntual del formulario
  protected actualizarCampo<K extends keyof UsuarioFormModel>(key: K, value: UsuarioFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el usuario en SQL Server y regreso al listado
  protected async guardarUsuario(event: Event): Promise<void> {
    event.preventDefault();
    if (this.guardando()) return;

    const f = this.form();
    const nombreCompleto = [f.primerNombre, f.segundoNombre, f.primerApellido, f.segundoApellido]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ');
    const ubigeoSel = this.ubigeos().find((ub) => ub.idDistrito === Number(f.idDistrito));
    const perfilSel = this.perfiles().find((p) => p.idPerfil === Number(f.idPerfil));
    const localSel = this.branches().find((b) => b.idLocal === Number(f.idLocal));
    const eraEdicion = Boolean(this.idEdicion());
    if (!eraEdicion && f.passwordInicial.trim().length < 8) {
      this.notificacion.mostrarAviso('Ingresa una contraseña inicial de al menos 8 caracteres para el nuevo usuario.');
      return;
    }

    this.guardando.set(true);
    try {
      await this.usuariosService.guardar({
        idUsuario: this.idEdicion() ?? undefined,
        codigo: f.codigo.trim().toUpperCase(),
        primerNombre: f.primerNombre.trim(),
        segundoNombre: f.segundoNombre.trim(),
        primerApellido: f.primerApellido.trim(),
        segundoApellido: f.segundoApellido.trim(),
        nombre: nombreCompleto || f.codigo.trim(),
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
        password: eraEdicion ? undefined : f.passwordInicial.trim(),
      });

      this.notificacion.mostrarExito(
        eraEdicion
          ? `Usuario ${nombreCompleto || f.codigo} actualizado.`
          : `Usuario ${nombreCompleto || f.codigo} registrado.`,
      );
      await this.router.navigateByUrl('/usuarios');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el usuario.'));
    } finally {
      this.guardando.set(false);
    }
  }
}
