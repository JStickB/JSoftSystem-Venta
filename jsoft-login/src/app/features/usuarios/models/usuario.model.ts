import { MasterEntityStatus } from '../../clientes/models/cliente.model';

export interface SystemUserRecord {
  idUsuario: string;
  codigo: string;
  tipoDocumento?: 'DNI' | 'CE';
  documento: string;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  nombre: string;
  correo: string;
  idDistrito?: number;
  distrito?: string;
  direccion?: string;
  telefono: string;
  profesion?: string;
  tipoSanguineo?: string;
  idPerfil?: number;
  perfil: string;
  idLocal?: number;
  local: string;
  estado: MasterEntityStatus;
}

export interface UsuarioApiDto {
  idUsuario: string;
  codigoUsuario: string;
  primerNombre?: string | null;
  segundoNombre?: string | null;
  primerApellido?: string | null;
  segundoApellido?: string | null;
  nombreCompleto: string;
  descMail?: string | null;
  tipoDocumento: string;
  numeroDocumento: string;
  idDistrito: number;
  descDireccion?: string | null;
  tipoSanguineo?: string | null;
  idLocal?: number | null;
  nombreLocal?: string | null;
  tiEstado: string;
  idsPerfiles: number[];
  nombresPerfiles: string[];
}
