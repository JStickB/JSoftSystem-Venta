import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUserEmail = signal<string | null>(null);

  signInDemo(email: string): void {
    this.currentUserEmail.set(email.trim());
  }

  signOut(): void {
    this.currentUserEmail.set(null);
  }
}
