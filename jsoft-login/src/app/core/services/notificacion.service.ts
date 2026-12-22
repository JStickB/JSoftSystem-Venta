import { Injectable, signal } from '@angular/core';

export interface NotificacionToast {
  id: number;
  tipo: 'exito' | 'error' | 'aviso';
  mensaje: string;
}

// Servicio global para mostrar avisos flotantes (toasts) de éxito, error o advertencia en toda la app
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private siguienteId = 1;
  private readonly lista = signal<NotificacionToast[]>([]);

  readonly notificaciones = this.lista.asReadonly();

  // Muestro un aviso verde cuando una operación (guardar, pagar, emitir) termina bien
  mostrarExito(mensaje: string, duracionMs = 4000): void {
    this.agregar('exito', mensaje, duracionMs);
  }

  // Muestro una alerta roja cuando el backend o una validación devuelve un error
  mostrarError(mensaje: string, duracionMs = 6000): void {
    this.agregar('error', mensaje, duracionMs);
  }

  // Muestro una notificación informativa (ej. sincronización o aviso operativo)
  mostrarAviso(mensaje: string, duracionMs = 4500): void {
    this.agregar('aviso', mensaje, duracionMs);
  }

  // Cierro manualmente una notificación por su identificador
  cerrar(id: number): void {
    this.lista.update((actuales) => actuales.filter((n) => n.id !== id));
  }

  private agregar(tipo: NotificacionToast['tipo'], mensaje: string, duracionMs: number): void {
    const id = this.siguienteId++;
    this.lista.update((actuales) => [...actuales.slice(-3), { id, tipo, mensaje }]);
    if (duracionMs > 0) {
      setTimeout(() => this.cerrar(id), duracionMs);
    }
  }
}
