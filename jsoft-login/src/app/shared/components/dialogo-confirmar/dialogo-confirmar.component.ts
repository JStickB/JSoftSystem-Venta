import { Component, ElementRef, input, output, viewChild } from '@angular/core';

// Diálogo nativo reutilizable para confirmar eliminaciones o acciones críticas en los listados
@Component({
  selector: 'app-dialogo-confirmar',
  templateUrl: './dialogo-confirmar.component.html',
})
export class DialogoConfirmarComponent {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input<string>('Eliminar');

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialogo');

  // Abro el modal nativo <dialog> centrado en pantalla
  abrir(): void {
    const dlg = this.dialogRef()?.nativeElement;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
  }

  // Cierro el modal nativo
  cerrar(): void {
    const dlg = this.dialogRef()?.nativeElement;
    if (dlg?.open) {
      dlg.close();
    }
    this.cancelar.emit();
  }

  // Emito el evento de confirmación hacia la página padre
  protected alConfirmar(): void {
    this.confirmar.emit();
  }
}
