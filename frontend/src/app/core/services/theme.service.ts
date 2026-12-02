import { Injectable, signal } from '@angular/core';

const CHAVE = 'agendafacil.tema';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly escuro = signal(this.lerInicial());

  constructor() {
    this.aplicar(this.escuro());
  }

  alternar(): void {
    const novo = !this.escuro();
    this.escuro.set(novo);
    this.aplicar(novo);
    try {
      localStorage.setItem(CHAVE, novo ? 'escuro' : 'claro');
    } catch {
      /* armazenamento indisponível: ignora */
    }
  }

  private lerInicial(): boolean {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) return salvo === 'escuro';
    } catch {
      /* ignora */
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }

  private aplicar(escuro: boolean): void {
    document.documentElement.classList.toggle('dark', escuro);
  }
}
