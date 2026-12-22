import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';

// Con este bloque muestro los metadatos de seguridad y auditoría operativa al pie de los formularios CRUD
@Component({
  selector: 'app-pie-auditoria',
  templateUrl: './pie-auditoria.component.html',
})
export class PieAuditoriaComponent {
  private readonly authService = inject(AuthService);

  readonly esEdicion = input<boolean>(false);
  readonly creadoPor = input<string>('');
  readonly fechaCreacion = input<string>('');
  readonly modificadoPor = input<string>('');
  readonly fechaModificacion = input<string>('');

  protected readonly usuarioActual = computed(
    () => this.authService.currentUserCode() ?? 'ADMIN01',
  );

  protected readonly etiquetaCreadoPor = computed(
    () => this.creadoPor().trim() || this.usuarioActual(),
  );

  protected readonly etiquetaFechaCreacion = computed(() => {
    if (this.fechaCreacion().trim()) return this.fechaCreacion();
    return this.esEdicion() ? 'Registrado en SQL Server' : 'Se registrará al guardar';
  });

  protected readonly etiquetaModificadoPor = computed(() => {
    if (this.modificadoPor().trim()) return this.modificadoPor();
    return this.esEdicion() ? this.usuarioActual() : 'Sin cambios';
  });

  protected readonly etiquetaFechaModificacion = computed(() => {
    if (this.fechaModificacion().trim()) return this.fechaModificacion();
    return this.esEdicion() ? 'Se actualizará al guardar' : 'Pendiente de registro';
  });
}
