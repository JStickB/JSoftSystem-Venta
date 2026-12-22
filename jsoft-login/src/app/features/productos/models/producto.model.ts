import { MasterEntityStatus } from '../../clientes/models/cliente.model';

export type IgvAffectationCode = '10' | '20' | '30';

export interface ProductInventoryItem {
  idProducto: string;
  codigoProducto: string;
  codigoBarra: string;
  codigoExterno?: string;
  descProducto: string;
  idCategoria?: number;
  categoriaPadre: string;
  categoriaHija: string;
  idMarca?: number;
  marca: string;
  unidadMedida: string;
  codigoUnidadSunat?: string;
  afectacionIgv?: IgvAffectationCode;
  tallaOEspecificacion: string;
  color: string;
  precioVenta: number;
  precioCosto: number;
  idLocal: number;
  idAlmacen: number;
  stockActual: number;
  stockMinimo: number;
  ofertaActiva?: string;
  porcentajeOferta?: number;
  estado?: MasterEntityStatus;
}

export interface ProductoApiDto {
  idProducto: string;
  codigoProducto?: string | null;
  codigoBarraProducto?: string | null;
  codigoExternoProducto?: string | null;
  descProducto?: string | null;
  idCategoria: number;
  descCategoria?: string | null;
  coUnidadMedida: string;
  descUnidadMedida?: string | null;
  codigoSunatUnidad?: string | null;
  idMarca: number;
  descMarca?: string | null;
  coMoneda: string;
  codigoAfectacionIgv: string;
  importePrecioVenta?: number | null;
  importePrecioCosto?: number | null;
  numeroTalla?: string | null;
  descColor?: string | null;
  tiEstado: string;
  stockTotal: number;
  stockMinimoTotal: number;
}
