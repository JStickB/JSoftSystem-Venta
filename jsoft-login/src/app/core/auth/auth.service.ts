import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUserEmail = signal<string | null>(null);

  // Guardo el correo en memoria para simular la sesión demo
  signInDemo(email: string): void {
    this.currentUserEmail.set(email.trim());
  }

  // Limpio el usuario activo al cerrar sesión
  signOut(): void {
    this.currentUserEmail.set(null);
  }
}
