import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductInventoryItem } from '../../../productos/models/producto.model';

// Con este componente muestro el buscador y la grilla de productos disponibles para agregar al comprobante
@Component({
  selector: 'app-catalogo-pos',
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './catalogo-pos.component.html',
})
export class CatalogoPosComponent {
  readonly productos = input.required<ProductInventoryItem[]>();
  readonly nombreAlmacen = input<string>('');
  readonly busqueda = input<string>('');
  readonly mostrarTodosLocales = input<boolean>(false);
  readonly cantidadesEnCarrito = input<Record<string, number>>({});

  readonly alCambiarBusqueda = output<string>();
  readonly alAlternarTodosLocales = output<void>();
  readonly alAgregarProducto = output<ProductInventoryItem>();

  protected obtenerCantidadEnCarrito(idProducto: string): number {
    return this.cantidadesEnCarrito()[idProducto] ?? 0;
  }
}
