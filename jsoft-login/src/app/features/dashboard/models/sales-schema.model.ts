export type DashboardSectionId =
  | 'overview'
  | 'new-sale'
  | 'invoices'
  | 'collections'
  | 'products'
  | 'inventory'
  | 'suppliers'
  | 'purchases'
  | 'customers'
  | 'offers'
  | 'users'
  | 'settings'
  | 'schema';

export type MasterEntityStatus = 'ACT' | 'INA';

export interface CustomerRecord {
  idCliente: string;
  codigoCliente: string;
  // Campos que vienen de persona
  tipoPersona: 'NAT' | 'JUR';
  tipoDocumento?: 'DNI' | 'RUC' | 'CE';
  numeroDocumento: string;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  razonSocial: string;
  correo: string;
  distrito: string;
  direccion?: string;
  // Campos propios de cliente
  fechaNacimiento?: string;
  sexo?: 'M' | 'F' | '';
  profesion?: string;
  cargo?: string;
  nombreContacto?: string;
  telefono?: string;
  direccionContacto?: string;
  estado?: MasterEntityStatus;
}

export interface SupplierRecord {
  idProveedor: string;
  codigoProveedor: string;
  // Campos que vienen de persona
  tipoPersona?: 'NAT' | 'JUR';
  tipoDocumento?: 'RUC' | 'DNI';
  ruc: string;
  primerNombre?: string;
  primerApellido?: string;
  razonSocial: string;
  correo: string;
  distrito: string;
  direccion?: string;
  // Campos propios de proveedor
  contactoNombre: string;
  contactoTelefono: string;
  contactoProfesion?: string;
  contactoCargo?: string;
  contactoDireccion?: string;
  estado: MasterEntityStatus;
}

export interface OfferRecord {
  idOferta: string;
  codigoOferta: string;
  nombreOferta: string;
  productoCodigo: string;
  productoNombre: string;
  porcentajeDescuento: number;
  cantidadMinima: number;
  fechaInicio: string;
  fechaFin: string;
  estado: MasterEntityStatus;
}

export interface SystemUserRecord {
  idUsuario: string;
  codigo: string;
  // Campos que vienen de persona
  tipoDocumento?: 'DNI' | 'CE';
  documento: string;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  nombre: string;
  correo: string;
  distrito?: string;
  direccion?: string;
  telefono: string;
  // Campos de usuario y perfil
  profesion?: string;
  tipoSanguineo?: string;
  perfil: string;
  local: string;
  estado: MasterEntityStatus;
}

export interface CategoryCatalogRecord {
  idCategoria: string;
  codigo: string;
  nombre: string;
  categoriaPadre: string;
  marcaPrincipal: string;
  unidadBase: string;
  estado: MasterEntityStatus;
}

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

export type PeriodFilter = 'today' | 'week' | 'month';

export type DocumentTypeCode = 'FAC' | 'BOL' | 'NCR';
export type PaymentTermCode = 'CON' | 'CRE';
export type RecordStatusCode = 'ACT' | 'PAG' | 'PEN' | 'VEN' | 'ANU';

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

export interface ProductInventoryItem {
  idProducto: string;
  codigoProducto: string;
  codigoBarra: string;
  codigoExterno?: string;
  descProducto: string;
  categoriaPadre: string;
  categoriaHija: string;
  marca: string;
  unidadMedida: string;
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

export interface InstallmentRecord {
  idCuota: string;
  idComprobante: string;
  numeroComprobante: string;
  clienteNombre: string;
  numeroCuota: number;
  importeValorCuota: number;
  fechaEmision: string;
  fechaVencimiento: string;
  estado: 'PAG' | 'PEN' | 'VEN';
  mora: number;
}

export interface PaymentTransaction {
  idPago: string;
  idComprobante: string;
  idCuota: string | null;
  numeroComprobante: string;
  importePago: number;
  fechaPago: string;
  idMediPago: number;
  medioPagoNombre: string;
  nroOperacion: string;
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
}

export interface KardexMovement {
  idKardex: number;
  idLocal: number;
  localNombre: string;
  idProducto: string;
  productoDesc: string;
  tipoKardex: 'E' | 'S' | 'A';
  motivo: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaMovimiento: string;
  cantidad: number;
  precioCosto: number;
  precioTotal: number;
  existenciaResultante: number;
}

export interface PurchaseOrderRecord {
  idOrdenCompra: string;
  numeroDocumento: string;
  proveedorNombre: string;
  proveedorRuc: string;
  contactoNombre: string;
  contactoTelefono: string;
  distrito: string;
  idLocal: number;
  almacenNombre: string;
  fechaEmision: string;
  tipoPago: string;
  subTotal: number;
  igv: number;
  descuento: number;
  total: number;
  estado: 'REC' | 'PEN' | 'APR';
  itemsCount: number;
}

export interface DailySeriesPoint {
  label: string;
  fullDate: string;
  ventas: number;
  compras: number;
  comprobantesCount: number;
}

export interface SchemaTableSummary {
  name: string;
  domain: 'Ventas y Facturación' | 'Cobranza y Pagos' | 'Catálogo e Inventario' | 'Compras y Proveedores' | 'Personas y Ubicación' | 'Seguridad y Auditoría';
  role: string;
  keyColumns: string[];
  status: 'active' | 'deprecated';
}

export interface DeprecatedTableSummary {
  name: string;
  reason: string;
}
