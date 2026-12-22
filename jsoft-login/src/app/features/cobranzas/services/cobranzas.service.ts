import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ConfiguracionService } from '../../configuracion/services/configuracion.service';
import { CuotaApiDto, InstallmentRecord, PaymentTransaction } from '../models/cobranza.model';

// Servicio del módulo Cobranzas y Cuotas conectado directamente a /api/cobranzas en el backend .NET
@Injectable({ providedIn: 'root' })
export class CobranzasService {
  private readonly api = inject(ApiClientService);
  private readonly configuracionService = inject(ConfiguracionService);

  private pagosSesion: PaymentTransaction[] = [];

  // Consulto las cuotas pendientes, vencidas y pagadas desde SQL Server
  async listarCuotas(): Promise<InstallmentRecord[]> {
    const raw = await this.api.get<CuotaApiDto[]>('/api/cobranzas/cuotas');
    return raw.map((c) => ({
      idCuota: c.idCuota,
      idComprobante: c.idComprobante,
      numeroComprobante: c.numeroComprobante || '',
      clienteNombre: c.clienteNombre || 'Cliente',
      numeroCuota: c.numeroCuota,
      importeValorCuota: Number(c.importeValorCuota),
      fechaEmision: (c.fechaEmision || '').slice(0, 10),
      fechaVencimiento: (c.feVencimiento || '').slice(0, 10),
      estado: c.tiEstado === 'PAG' ? 'PAG' : c.tiEstado === 'VEN' ? 'VEN' : 'PEN',
      mora: Number(c.mora || 0),
    }));
  }

  // Devuelvo la bitácora de abonos registrados durante la sesión actual
  async listarPagos(): Promise<PaymentTransaction[]> {
    return [...this.pagosSesion];
  }

  // Registro el cobro de una cuota en SQL Server y lo añado a la bitácora de ingresos
  async pagarCuota(
    cuota: InstallmentRecord,
    idMediPago: number,
    nroOperacion: string,
  ): Promise<void> {
    const totalPaid = Number((cuota.importeValorCuota + cuota.mora).toFixed(2));
    const operacion = nroOperacion.trim() || `OP-${Date.now().toString().slice(-6)}`;

    await this.api.post(`/api/cobranzas/cuotas/${encodeURIComponent(cuota.idCuota)}/pagar`, {
      idMediPago,
      importePagado: totalPaid,
      moraCobrada: cuota.mora,
      nroOperacion: operacion,
    });

    const method =
      this.configuracionService.mediosPago.find((m) => m.idMediPago === idMediPago) ??
      this.configuracionService.mediosPago[0];
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const fechaPago = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

    this.pagosSesion = [
      {
        idPago: `pag-${Date.now()}`,
        idComprobante: cuota.idComprobante,
        numeroComprobante: cuota.numeroComprobante,
        idCuota: cuota.idCuota,
        idMediPago: method?.idMediPago ?? idMediPago,
        importePago: totalPaid,
        fechaPago,
        medioPagoNombre: method?.descMedioPago ?? 'Pago registrado',
        nroOperacion: operacion,
      },
      ...this.pagosSesion,
    ];
  }
}
