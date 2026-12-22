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

export interface OrdenCompraApiDto {
  idOrdenCompra: string;
  proveedorNombre?: string | null;
  proveedorRuc?: string | null;
  numeroDocumento?: string | null;
  descTipoPago?: string | null;
  fechaEmision?: string | null;
  idLocal?: number | null;
  descAlmacen?: string | null;
  importeSubxTotal: number;
  importeIgvx: number;
  importeDescuento: number;
  importeTotal: number;
  tiEstado?: string | null;
}
