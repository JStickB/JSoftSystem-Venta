import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { SystemUserRecord, UsuarioApiDto } from '../models/usuario.model';

export interface OpcionPerfilRbac {
  idPerfil: number;
  descPerfil: string;
}

// Servicio del módulo Usuarios y Perfiles conectado directamente a /api/usuarios en el backend .NET
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly api = inject(ApiClientService);

  // Listo todos los usuarios registrados junto con su perfil RBAC y local asignado
  async listar(): Promise<SystemUserRecord[]> {
    const raw = await this.api.get<UsuarioApiDto[]>('/api/usuarios');
    return raw.map((u) => ({
      idUsuario: u.idUsuario,
      codigo: u.codigoUsuario,
      tipoDocumento: u.tipoDocumento === 'CE' ? 'CE' : 'DNI',
      documento: u.numeroDocumento,
      primerNombre: u.primerNombre || '',
      segundoNombre: u.segundoNombre || '',
      primerApellido: u.primerApellido || '',
      segundoApellido: u.segundoApellido || '',
      nombre: u.nombreCompleto,
      correo: u.descMail || '',
      idDistrito: u.idDistrito,
      distrito: `Ubigeo ${u.idDistrito}`,
      direccion: u.descDireccion || '',
      telefono: '',
      tipoSanguineo: u.tipoSanguineo || '',
      idPerfil: u.idsPerfiles?.[0] ?? 1,
      perfil: u.nombresPerfiles?.[0] || 'Operador',
      idLocal: u.idLocal ?? 1,
      local: u.nombreLocal || 'Sede Central',
      estado: u.tiEstado === 'INA' ? 'INA' : 'ACT',
    }));
  }

  // Busco un usuario específico por su ID para cargarlo en el formulario de edición
  async obtenerPorId(idUsuario: string): Promise<SystemUserRecord | null> {
    const lista = await this.listar();
    return lista.find((u) => u.idUsuario === idUsuario) ?? null;
  }

  // Consulto los perfiles RBAC activos para el combo del formulario de usuarios
  async listarPerfiles(): Promise<OpcionPerfilRbac[]> {
    const raw = await this.api.get<{ idPerfil: number; descPerfil: string }[]>('/api/usuarios/perfiles');
    return raw.map((p) => ({ idPerfil: p.idPerfil, descPerfil: p.descPerfil }));
  }

  // Registro un usuario nuevo (POST con contraseña inicial real) o actualizo uno existente (PUT)
  async guardar(
    input: Omit<SystemUserRecord, 'idUsuario'> & { idUsuario?: string; password?: string },
  ): Promise<void> {
    const body = {
      codigoUsuario: input.codigo.trim().toUpperCase(),
      tipoDocumento: input.tipoDocumento ?? 'DNI',
      numeroDocumento: input.documento.trim(),
      primerNombre: input.primerNombre || input.nombre.trim(),
      segundoNombre: input.segundoNombre || null,
      primerApellido: input.primerApellido || 'Operador',
      segundoApellido: input.segundoApellido || null,
      descMail: input.correo.trim(),
      idDistrito: input.idDistrito ?? 1,
      descDireccion: input.direccion || null,
      tipoSanguineo: input.tipoSanguineo || null,
      idLocal: input.idLocal ?? 1,
      idsPerfiles: [input.idPerfil ?? 1],
    };

    if (input.idUsuario && this.esGuid(input.idUsuario)) {
      await this.api.put(`/api/usuarios/${encodeURIComponent(input.idUsuario)}`, body);
    } else {
      await this.api.post('/api/usuarios', { ...body, password: input.password?.trim() || '' });
    }
  }

  // Cambio el estado activo/inactivo del usuario en SQL Server
  async cambiarEstado(idUsuario: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    await this.api.patch(`/api/usuarios/${encodeURIComponent(idUsuario)}/estado`, {
      tiEstado: nuevoEstado,
    });
  }

  // Inactivo lógicamente el usuario en SQL Server
  async eliminar(idUsuario: string): Promise<void> {
    await this.cambiarEstado(idUsuario, 'INA');
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
