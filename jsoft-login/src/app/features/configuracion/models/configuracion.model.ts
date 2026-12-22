import { MasterEntityStatus } from '../../clientes/models/cliente.model';
import { DocumentTypeCode, SunatDocumentTypeCode } from '../../ventas/models/venta.model';

export interface CategoryCatalogRecord {
  idCategoria: string;
  codigo: string;
  nombre: string;
  categoriaPadre: string;
  marcaPrincipal: string;
  unidadBase: string;
  estado: MasterEntityStatus;
}

export interface CompanyFiscalConfig {
  ruc: string;
  razonSocial: string;
  nombreComercial: string;
  direccionFiscal: string;
  ubigeo: string;
  distrito: string;
  igvPorcentaje: number;
  entornoSunat: 'BETA' | 'PRODUCCION';
  canalEmision: 'PSE' | 'DIRECTO_SUNAT';
  proveedorPse: string;
  usuarioSol: string;
  certificadoVencimiento: string;
}

export interface DocumentSeriesRecord {
  idSerie: string;
  idLocal: number;
  localNombre: string;
  tipoDocumento: DocumentTypeCode;
  codigoSunat: SunatDocumentTypeCode;
  serie: string;
  correlativoActual: number;
  estado: MasterEntityStatus;
}

export interface StoreBranch {
  idLocal: number;
  descLocal: string;
  distrito: string;
  direccion: string;
  almacenId: number;
  descAlmacen: string;
  estado?: MasterEntityStatus;
}

export interface PaymentMethodInfo {
  idMediPago: number;
  descMedioPago: string;
  hasQr: boolean;
  isDefault: boolean;
}

export interface EmpresaApiDto {
  idEmpresa: number;
  numeroRuc: string;
  descRazonSocial: string;
  descNombreComercial?: string | null;
  idDistrito: number;
  descDireccionFiscal: string;
  porcentajeIgv: number;
  entornoSunat: string;
  canalEnvioSunat: string;
  descProveedorPse?: string | null;
  usuarioSolSecundario?: string | null;
  rutaCertificadoDigital?: string | null;
  feVencimientoCertificado?: string | null;
}

export interface LocalApiDto {
  idLocal: number;
  idEmpresa?: number | null;
  codigoLocalSunat: string;
  descLocal?: string | null;
  idDistrito: number;
  descDireccion?: string | null;
  tiEstado: string;
}

export interface AlmacenApiDto {
  idAlmacen: number;
  descAlmacen?: string | null;
  idDistrito: number;
  descDireccionAlmacen?: string | null;
  tiEstado: string;
}

export interface SerieApiDto {
  idSerie: number;
  idLocal: number;
  tipoDocumento: string;
  codigoSerie: string;
  numeroCorrelativoActual: number;
  tiEstado: string;
}

export interface CategoriaApiDto {
  idCategoria: number;
  codigoCategoria: string;
  descCategoria: string;
  idCategoriaPadre?: number | null;
  tiEstado: string;
}

export interface MarcaApiDto {
  idMarca: number;
  descMarca: string;
  tiEstado: string;
}

export interface MaestrosApiDto {
  tiposPago?: { codigo: string; descripcion: string; extra?: string | null }[];
  mediosPago?: {
    idMediPago: number;
    descMedioPago?: string | null;
    descImagenQr?: string | null;
    stPredeterminado?: string | null;
  }[];
}
