import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

// Con este componente muestro los botones compactos con íconos SVG (editar, activar/desactivar y eliminar) en las tablas CRUD
@Component({
  selector: 'app-acciones-tabla',
  imports: [RouterLink],
  templateUrl: './acciones-tabla.component.html',
})
export class AccionesTablaComponent {
  readonly nombreRegistro = input.required<string>();
  readonly estaActivo = input<boolean>(true);
  readonly rutaEditar = input<string | readonly unknown[] | null>(null);
  readonly mostrarVerDetalle = input<boolean>(false);

  readonly alVerDetalle = output<void>();
  readonly alEditar = output<void>();
  readonly alAlternarEstado = output<void>();
  readonly alEliminar = output<void>();
}
