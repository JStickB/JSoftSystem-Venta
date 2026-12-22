import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface CampoDetalleRegistro {
  etiqueta: string;
  valor: string;
}

// Con este modal nativo muestro el detalle de solo lectura de un registro y un acceso directo para editarlo
@Component({
  selector: 'app-dialogo-detalle',
  imports: [RouterLink],
  templateUrl: './dialogo-detalle.component.html',
})
export class DialogoDetalleComponent {
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('detailDialog');

  readonly titulo = input<string>('Detalle del registro');
  readonly nombrePrincipal = input<string>('');
  readonly codigoSecundario = input<string>('');
  readonly estaActivo = input<boolean>(true);
  readonly campos = input<CampoDetalleRegistro[]>([]);
  readonly rutaEditar = input<string | readonly unknown[] | null>(null);

  readonly alEditar = output<void>();
  readonly alCerrar = output<void>();

  abrir(): void {
    const dialog = this.dialogRef()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  cerrar(): void {
    const dialog = this.dialogRef()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.alCerrar.emit();
  }

  protected alHacerClicEnFondo(event: MouseEvent): void {
    const dialog = this.dialogRef()?.nativeElement;
    if (event.target === dialog) {
      this.cerrar();
    }
  }

  protected alPulsarEditarModal(): void {
    this.cerrar();
    this.alEditar.emit();
  }
}
