import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { AuthService } from '../../core/services/auth.service';
import { AgendamentoModalComponent } from './agendamento-modal.component';
import { ThemeToggleComponent } from './theme-toggle.component';
import { ToastContainerComponent } from './toast-container.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [ThemeToggleComponent, RouterOutlet, RouterLink, RouterLinkActive, AgendamentoModalComponent, ToastContainerComponent],
  template: `
    <div class="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <!-- Sidebar Desktop -->
      <aside class="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div class="px-5 py-5 border-b border-slate-100">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
              AF
            </div>
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900 truncate">
                {{ auth.usuario()?.nomeNegocio || 'Agenda Fácil' }}
              </p>
              <p class="text-xs text-slate-500 truncate">
                {{ auth.usuario()?.nome }}
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="modalAgendamento.abrirNovo()"
            class="mt-4 w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <span class="text-base leading-none">+</span>
            <span>Novo agendamento</span>
          </button>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1">
          <a
            routerLink="/dashboard"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition"
          >
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" />
            </svg>
            <span>Início</span>
          </a>

          <a
            routerLink="/agenda"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition"
          >
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Agenda</span>
          </a>

          <a
            routerLink="/contatos"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition"
          >
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 10h8m-8 4h5m-9 5l1.5-4.5A8 8 0 1112 20a8.3 8.3 0 01-4-.9L4 19z" />
            </svg>
            <span>Contatos</span>
          </a>

          <a
            routerLink="/clientes"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition"
          >
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-1a4 4 0 00-3-3.87M9 20H4v-1a4 4 0 013-3.87m9-4.13a4 4 0 10-8 0 4 4 0 008 0zm6 2a3 3 0 10-6 0" />
            </svg>
            <span>{{ auth.rotuloPlural() }}</span>
          </a>

          <a
            routerLink="/configuracoes"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition"
          >
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Configurações</span>
          </a>
        </nav>

        <div class="p-3 border-t border-slate-100 flex items-center gap-2">
          <app-theme-toggle class="shrink-0" />
          <button
            type="button"
            (click)="auth.logout()"
            class="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" />
            </svg>
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      <!-- Header Mobile (com botão Novo Agendamento sempre visível) -->
      <header class="md:hidden sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 px-3 sm:px-4 py-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            AF
          </div>
          <span class="font-bold text-sm text-slate-900 truncate">
            {{ auth.usuario()?.nomeNegocio || 'Agenda Fácil' }}
          </span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <app-theme-toggle />
          <button
            type="button"
            (click)="auth.logout()"
            aria-label="Sair da conta"
            title="Sair da conta"
            class="w-9 h-9 rounded-xl flex items-center justify-center bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shadow-sm transition cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" />
            </svg>
          </button>
          <button
            type="button"
            (click)="modalAgendamento.abrirNovo()"
            class="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm whitespace-nowrap cursor-pointer"
          >
            + Novo agendamento
          </button>
        </div>
      </header>

      <!-- Área Principal -->
      <main class="flex-1 md:pl-64 pb-24 md:pb-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <router-outlet />
        </div>
      </main>

      <!-- Barra Inferior Mobile -->
      <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 pb-safe">
        <div class="grid grid-cols-5 h-16">
          <a
            routerLink="/dashboard"
            routerLinkActive="text-blue-600 font-semibold"
            class="flex flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" />
            </svg>
            <span>Início</span>
          </a>

          <a
            routerLink="/agenda"
            routerLinkActive="text-blue-600 font-semibold"
            class="flex flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Agenda</span>
          </a>

          <a
            routerLink="/contatos"
            routerLinkActive="text-blue-600 font-semibold"
            class="flex flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 10h8m-8 4h5m-9 5l1.5-4.5A8 8 0 1112 20a8.3 8.3 0 01-4-.9L4 19z" />
            </svg>
            <span>Contatos</span>
          </a>

          <a
            routerLink="/clientes"
            routerLinkActive="text-blue-600 font-semibold"
            class="flex flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-1a4 4 0 00-3-3.87M9 20H4v-1a4 4 0 013-3.87m9-4.13a4 4 0 10-8 0 4 4 0 008 0z" />
            </svg>
            <span class="truncate max-w-[72px]">{{ auth.rotuloPlural() }}</span>
          </a>

          <a
            routerLink="/configuracoes"
            routerLinkActive="text-blue-600 font-semibold"
            class="flex flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Configurações</span>
          </a>
        </div>
      </nav>

      <!-- Modal Global de Agendamento & Toasts -->
      <app-agendamento-modal />
      <app-toast-container />
    </div>
  `
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly modalAgendamento = inject(AgendamentoModalService);
}
