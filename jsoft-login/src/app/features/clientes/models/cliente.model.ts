export type MasterEntityStatus = 'ACT' | 'INA';

export interface CustomerRecord {
  idCliente: string;
  codigoCliente: string;
  tipoPersona: 'NAT' | 'JUR';
  tipoDocumento?: 'DNI' | 'RUC' | 'CE';
  numeroDocumento: string;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  razonSocial: string;
  correo: string;
  idDistrito?: number;
  distrito: string;
  direccion?: string;
  fechaNacimiento?: string;
  sexo?: 'M' | 'F' | '';
  profesion?: string;
  cargo?: string;
  nombreContacto?: string;
  telefono?: string;
  direccionContacto?: string;
  estado?: MasterEntityStatus;
}

export interface ClienteApiDto {
  idCliente: string;
  coCliente: string;
  tiPersona: string;
  tipoDocumento: string;
  numeroDocumento: string;
  primerNombre?: string | null;
  segundoNombre?: string | null;
  primerApellido?: string | null;
  segundoApellido?: string | null;
  descRazonSocial?: string | null;
  nombreCompleto: string;
  descMail?: string | null;
  idDistrito: number;
  descDistrito?: string | null;
  descDireccion?: string | null;
  feNacimiento?: string | null;
  opSexo?: string | null;
  nombreContacto?: string | null;
  numeroTelefonoContacto?: string | null;
  descDireccionContacto?: string | null;
  tiEstado: string;
}
