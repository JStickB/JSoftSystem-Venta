import { MasterEntityStatus } from '../../clientes/models/cliente.model';

export interface SupplierRecord {
  idProveedor: string;
  codigoProveedor: string;
  tipoPersona?: 'NAT' | 'JUR';
  tipoDocumento?: 'RUC' | 'DNI';
  ruc: string;
  primerNombre?: string;
  primerApellido?: string;
  razonSocial: string;
  correo: string;
  idDistrito?: number;
  distrito: string;
  direccion?: string;
  contactoNombre: string;
  contactoTelefono: string;
  contactoProfesion?: string;
  contactoCargo?: string;
  contactoDireccion?: string;
  estado: MasterEntityStatus;
}

export interface ProveedorApiDto {
  idProveedor: string;
  tiPersona: string;
  tipoDocumento: string;
  numeroDocumento: string;
  primerNombre?: string | null;
  primerApellido?: string | null;
  descRazonSocial?: string | null;
  nombreCompleto: string;
  descMail?: string | null;
  idDistrito: number;
  descDistrito?: string | null;
  descDireccion?: string | null;
  nombreContacto?: string | null;
  numeroTelefonoContacto?: string | null;
  descDireccionContacto?: string | null;
  tiEstado: string;
}
