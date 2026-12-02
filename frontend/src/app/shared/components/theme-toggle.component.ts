import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      (click)="tema.alternar()"
      [attr.aria-label]="tema.escuro() ? 'Ativar modo claro' : 'Ativar modo noturno'"
      [attr.title]="tema.escuro() ? 'Modo claro' : 'Modo noturno'"
      class="w-10 h-10 rounded-xl flex items-center justify-center bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-300 hover:bg-white dark:hover:bg-slate-700 shadow-sm backdrop-blur transition cursor-pointer"
    >
      @if (tema.escuro()) {
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path stroke-linecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      } @else {
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
      }
    </button>
  `
})
export class ThemeToggleComponent {
  readonly tema = inject(ThemeService);
}
