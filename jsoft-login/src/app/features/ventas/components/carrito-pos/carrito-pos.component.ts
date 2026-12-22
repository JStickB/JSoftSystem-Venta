import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductInventoryItem } from '../../../productos/models/producto.model';

export interface LineaCarritoCalculada {
  product: ProductInventoryItem;
  cantidad: number;
  porcentajeDescuento: number;
  porcentajeDescuentoProveedor: number;
  importeDescuento: number;
  importeDescuentoProveedor: number;
  importeDescuentoTotal: number;
  importeFinal: number;
}

export interface CambioCantidadLinea {
  idProducto: string;
  delta: number;
}

export interface CambioDescuentoLinea {
  idProducto: string;
  campo: 'porcentajeDescuento' | 'porcentajeDescuentoProveedor';
  valor: number;
}

// Con este componente muestro las líneas agregadas al comprobante, sus cantidades y descuentos
@Component({
  selector: 'app-carrito-pos',
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './carrito-pos.component.html',
})
export class CarritoPosComponent {
  readonly lineas = input.required<LineaCarritoCalculada[]>();

  readonly alCambiarCantidad = output<CambioCantidadLinea>();
  readonly alCambiarDescuento = output<CambioDescuentoLinea>();
  readonly alQuitarProducto = output<string>();
}
