export type PeriodFilter = 'today' | 'week' | 'month';
export type DocumentTypeCode = 'FAC' | 'BOL' | 'NCR' | 'NDB';
export type SunatDocumentTypeCode = '01' | '03' | '07' | '08';
export type SunatStatusCode = 'ACEPTADO' | 'PENDIENTE' | 'OBSERVADO' | 'RECHAZADO' | 'ANULADO';
export type PaymentTermCode = 'CON' | 'CRE';
export type RecordStatusCode = 'ACT' | 'PAG' | 'PEN' | 'VEN' | 'ANU';

export interface NewSaleCartItemInput {
  idProducto: string;
  cantidad: number;
  porcentajeDescuento: number;
  porcentajeDescuentoProveedor: number;
}

export interface RegisterSalePayload {
  idLocal: number;
  tipoDocumento: 'FAC' | 'BOL';
  idCliente: string;
  clienteNombre: string;
  clienteDocumento: string;
  tipoPersona: 'NAT' | 'JUR';
  idMediPago: number;
  tipoPago: PaymentTermCode;
  montoInicial: number;
  numeroCuotas: number;
  diasEntreCuotas: number;
  nroOperacion: string;
  vendedorCodigo: string;
  items: NewSaleCartItemInput[];
}

export interface CreditDebitNotePayload {
  idComprobanteOrigen: string;
  tipoNota: 'NCR' | 'NDB';
  codigoMotivo: string;
  descripcionMotivo: string;
  sustento: string;
  montoAjuste: number;
  anularTotal: boolean;
}

export interface SunatVoidCommunication {
  idComunicacion: string;
  tipo: 'RA' | 'RC';
  identificador: string;
  fechaComunicacion: string;
  numeroComprobante: string;
  motivo: string;
  numeroTicket: string;
  estado: 'ACEPTADO' | 'PROCESANDO';
}

export interface ReceiptLineItem {
  idProducto: string;
  codigoProducto: string;
  descProducto: string;
  cantidad: number;
  precioUnitario: number;
  porcentajeDescuento: number;
  importeDescuento: number;
  porcentajeDescuentoProveedor: number;
  importeDescuentoProveedor: number;
  importeDescuentoTotal: number;
  importeFinal: number;
}

export interface SalesReceipt {
  idComprobante: string;
  tipoDocumento: DocumentTypeCode;
  tipoDocumentoDesc: string;
  numeroComprobante: string;
  idCliente: string;
  clienteNombre: string;
  clienteDocumento: string;
  tipoPersona: 'NAT' | 'JUR';
  fechaEmision: string;
  horaEmision: string;
  periodBucket: PeriodFilter;
  importeSubTotal: number;
  importeIgv: number;
  importeTotal: number;
  idMediPago: number;
  medioPagoNombre: string;
  tipoPago: PaymentTermCode;
  montoInicial: number;
  importePendiente: number;
  estado: RecordStatusCode;
  idLocal: number;
  localNombre: string;
  vendedorCodigo: string;
  detalles: ReceiptLineItem[];
  codigoTipoSunat?: SunatDocumentTypeCode;
  estadoSunat?: SunatStatusCode;
  codigoRespuestaSunat?: string;
  mensajeSunat?: string;
  hashCpe?: string;
  comprobanteRefNumero?: string;
  motivoNotaCodigo?: string;
  motivoNotaDesc?: string;
  ticketBaja?: string;
  urlXmlReal?: string;
  urlCdrReal?: string;
  enviadoPorApiReal?: boolean;
}

export interface DailySeriesPoint {
  label: string;
  fullDate: string;
  ventas: number;
  compras: number;
  comprobantesCount: number;
}

export interface DetalleComprobanteApiDto {
  idProducto: string;
  codigoProducto?: string | null;
  descProducto?: string | null;
  unidadSunat?: string | null;
  numeroCantidad: number;
  codigoAfectacionIgv: string;
  importeValorUnitario: number;
  importePrecio: number;
  importeIgvItem: number;
  importeDescuentoTotal: number;
  importeFinal: number;
}

export interface ComprobanteResumenApiDto {
  idComprobante: string;
  tipoDocumento: string;
  codigoSunatDoc?: string | null;
  numeroComprobante?: string | null;
  idCliente: string;
  clienteNombre?: string | null;
  clienteTipoDoc?: string | null;
  clienteNumeroDoc?: string | null;
  coMoneda: string;
  fechaEmision?: string | null;
  importeSubxTotal: number;
  importeIgvx: number;
  importeTotal: number;
  idMediPago?: number | null;
  descMedioPago?: string | null;
  idTipoPago: number;
  codigoTipoPago?: string | null;
  importePendiente: number;
  montoInicial: number;
  estadoEnvioSunat: string;
  codigoRespuestaSunat?: string | null;
  mensajeRespuestaSunat?: string | null;
  codigoHashSunat?: string | null;
  rutaArchivoXml?: string | null;
  rutaArchivoCdr?: string | null;
  numeroComprobanteModificado?: string | null;
  codigoMotivoNota?: string | null;
  descMotivoNota?: string | null;
  tiEstado: string;
  idLocal?: number | null;
  descLocal?: string | null;
}

export interface ComprobanteCompletoApiDto extends ComprobanteResumenApiDto {
  detalles: DetalleComprobanteApiDto[];
}

export interface BajaApiDto {
  idComunicacion: string;
  tipoEnvioBaja: string;
  codigoComunicacionSunat: string;
  idComprobante: string;
  numeroComprobante?: string | null;
  feComunicacion: string;
  descMotivoBaja: string;
  numeroTicketSunat?: string | null;
  estadoEnvioSunat: string;
  tiEstado: string;
}
