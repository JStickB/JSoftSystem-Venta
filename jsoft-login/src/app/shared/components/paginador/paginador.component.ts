import { Component, input, output } from '@angular/core';

// Componente reutilizable de paginación (10 registros por página) para todas las tablas del ERP
@Component({
  selector: 'app-paginador',
  templateUrl: './paginador.component.html',
})
export class PaginadorComponent {
  readonly rango = input.required<string>();
  readonly total = input.required<number>();
  readonly etiqueta = input<string>('registros');
  readonly paginaActual = input.required<number>();
  readonly totalPaginas = input.required<number>();

  readonly cambioPagina = output<number>();

  // Retrocedo una página si no estoy en la primera
  protected irAnterior(): void {
    if (this.paginaActual() > 1) {
      this.cambioPagina.emit(this.paginaActual() - 1);
    }
  }

  // Avanzo una página si todavía hay páginas disponibles
  protected irSiguiente(): void {
    if (this.paginaActual() < this.totalPaginas()) {
      this.cambioPagina.emit(this.paginaActual() + 1);
    }
  }
}
