import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="fixed bottom-20 md:bottom-6 right-3 left-3 md:left-auto md:w-96 z-50 flex flex-col gap-2 pointer-events-none">
      @for (t of toastService.toasts(); track t.id) {
        <div
          class="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all"
          [class]="classesPorTipo(t.tipo)"
          role="status"
        >
          <span class="leading-snug">{{ t.mensagem }}</span>
          <div class="flex items-center gap-2 shrink-0">
            @if (t.acaoTexto) {
              <button
                type="button"
                (click)="toastService.executarAcao(t)"
                class="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-semibold underline underline-offset-2 transition cursor-pointer"
              >
                {{ t.acaoTexto }}
              </button>
            }
            <button
              type="button"
              (click)="toastService.remover(t.id)"
              class="opacity-80 hover:opacity-100 p-1 cursor-pointer"
              aria-label="Fechar aviso"
            >
              ✕
            </button>
          </div>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  classesPorTipo(tipo: 'sucesso' | 'erro' | 'aviso' | 'info'): string {
    switch (tipo) {
      case 'sucesso':
        return 'bg-slate-900 text-white border-slate-800';
      case 'erro':
        return 'bg-rose-600 text-white border-rose-700';
      case 'aviso':
        return 'bg-amber-600 text-white border-amber-700';
      default:
        return 'bg-blue-600 text-white border-blue-700';
    }
  }
}
