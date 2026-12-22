import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaymentMethodInfo } from '../../../configuracion/models/configuracion.model';
import { PaymentTermCode } from '../../models/venta.model';

export interface CuotaCronogramaPreview {
  numeroCuota: number;
  fechaVencimiento: string;
  importeValorCuota: number;
}

// Con este componente gestiono la condición de pago, el medio de pago, las cuotas de crédito y el resumen de totales
@Component({
  selector: 'app-pago-pos',
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './pago-pos.component.html',
})
export class PagoPosComponent {
  readonly tipoPago = input.required<PaymentTermCode>();
  readonly mediosPago = input.required<PaymentMethodInfo[]>();
  readonly idMedioPagoSeleccionado = input.required<number>();
  readonly nroOperacion = input<string>('');
  readonly montoInicial = input<number>(0);
  readonly numeroCuotas = input<number>(2);
  readonly diasEntreCuotas = input<number>(30);
  readonly saldoPendienteCredito = input<number>(0);
  readonly cronogramaCuotas = input<CuotaCronogramaPreview[]>([]);
  readonly subtotal = input<number>(0);
  readonly igv = input<number>(0);
  readonly totalDescuentos = input<number>(0);
  readonly totalCobrar = input<number>(0);

  readonly alCambiarTipoPago = output<PaymentTermCode>();
  readonly alCambiarMedioPago = output<number>();
  readonly alCambiarNroOperacion = output<string>();
  readonly alCambiarMontoInicial = output<number>();
  readonly alCambiarNumeroCuotas = output<number>();
  readonly alCambiarDiasCuotas = output<number>();
}
