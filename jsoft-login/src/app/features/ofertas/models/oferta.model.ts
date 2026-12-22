import { MasterEntityStatus } from '../../clientes/models/cliente.model';

export interface OfferRecord {
  idOferta: string;
  codigoOferta: string;
  nombreOferta: string;
  idProducto?: string;
  productoCodigo: string;
  productoNombre: string;
  porcentajeDescuento: number;
  cantidadMinima: number;
  fechaInicio: string;
  fechaFin: string;
  estado: MasterEntityStatus;
}

export interface OfertaApiDto {
  idOferta: string;
  descOferta?: string | null;
  feInicio?: string | null;
  feFinal?: string | null;
  tiEstado?: string | null;
  productos: {
    idProducto: string;
    codigoProducto?: string | null;
    descProducto?: string | null;
    cantidadMinima: number;
    porcentajeDescuento: number;
  }[];
}
