import { Component, computed, input } from '@angular/core';

// Con este componente muestro un avatar circular con las 2 iniciales del nombre principal en las tablas CRUD
@Component({
  selector: 'app-avatar-iniciales',
  templateUrl: './avatar-iniciales.component.html',
})
export class AvatarInicialesComponent {
  readonly texto = input.required<string>();

  protected readonly iniciales = computed(() => {
    const limpio = this.texto().trim();
    if (!limpio) return 'JS';
    const palabras = limpio.split(/\s+/).filter(Boolean);
    if (palabras.length === 1) {
      return palabras[0].slice(0, 2).toUpperCase();
    }
    return (palabras[0][0] + palabras[1][0]).toUpperCase();
  });
}
