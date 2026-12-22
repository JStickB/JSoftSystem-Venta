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

export interface CuotaApiDto {
  idCuota: string;
  idComprobante: string;
  numeroComprobante?: string | null;
  clienteNombre?: string | null;
  numeroCuota: number;
  importeValorCuota: number;
  mora: number;
  fechaEmision?: string | null;
  feVencimiento?: string | null;
  tiEstado: string;
}
