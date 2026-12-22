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

export interface KardexApiDto {
  idKardex: number;
  idLocal?: number | null;
  descLocal?: string | null;
  idProducto?: string | null;
  descProducto?: string | null;
  tipoKardex?: string | null;
  feMovimiento?: string | null;
  descMotivo?: string | null;
  tipoDocumento: string;
  numeroDocumento?: string | null;
  numeroCantidad: number;
  importePrecioCosto: number;
  importePrecioTotal: number;
  localCantidadExistencia: number;
}
