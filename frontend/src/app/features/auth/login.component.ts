import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle.component';
import { extrairMensagemErro } from '../../shared/utils/format.utils';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <div class="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      <!-- Painel visual (desktop) -->
      <aside class="hidden lg:block relative lg:w-1/2 xl:w-3/5 overflow-hidden">
        <img src="login-hero.svg" alt="" class="absolute inset-0 w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"></div>
        <div class="absolute bottom-0 left-0 right-0 p-12 xl:p-16 text-white">
          <h2 class="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
            Sua agenda organizada,<br />seus clientes bem atendidos.
          </h2>
          <p class="mt-4 max-w-md text-blue-100 text-base">
            Agende, acompanhe e fale com seus clientes em poucos cliques.
          </p>
        </div>
      </aside>

      <!-- Painel do formulário -->
      <main class="relative flex-1 flex flex-col justify-center px-4 py-10 sm:px-8">
        <!-- Topo direito: marca + modo noturno -->
        <div class="absolute top-4 right-4 sm:top-6 sm:right-8 flex items-center gap-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
              AF
            </div>
            <span class="hidden sm:inline text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Agenda Fácil
            </span>
          </div>
          <app-theme-toggle />
        </div>

        <div class="w-full max-w-md mx-auto">
          <h1 class="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Bem-vindo de volta</h1>
          <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Entre para gerenciar sua agenda e seus contatos.
          </p>

          <div class="mt-8 bg-white dark:bg-slate-900 py-7 px-5 shadow-xl shadow-slate-200/60 dark:shadow-none rounded-3xl border border-slate-200 dark:border-slate-800 sm:px-8">
            @if (erro()) {
              <div class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {{ erro() }}
              </div>
            }

            <form (ngSubmit)="entrar()" class="space-y-4">
              <div>
                <label for="email" class="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">E-mail</label>
                <input
                  id="email"
                  type="email"
                  required
                  [(ngModel)]="email"
                  name="email"
                  placeholder="seu@email.com"
                  class="w-full px-3.5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none"
                />
              </div>

              <div>
                <label for="senha" class="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Senha</label>
                <input
                  id="senha"
                  type="password"
                  required
                  [(ngModel)]="senha"
                  name="senha"
                  placeholder="••••••"
                  class="w-full px-3.5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none"
                />
              </div>

              <button
                type="submit"
                [disabled]="carregando()"
                class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition cursor-pointer inline-flex items-center justify-center gap-2"
              >
                @if (carregando()) {
                  <svg class="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
                    <path class="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"></path>
                  </svg>
                  <span>Entrando...</span>
                } @else {
                  <span>Entrar</span>
                }
              </button>
            </form>

            <div class="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
              @if (exibirDemo) {
                <button
                  type="button"
                  [disabled]="carregando()"
                  (click)="preencherDemo()"
                  class="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 font-medium text-xs transition cursor-pointer"
                >
                  Usar conta de demonstração (demo&#64;agendafacil.com)
                </button>
              }

              <p class="text-center text-sm text-slate-600 dark:text-slate-400">
                Ainda não tem conta?
                <a routerLink="/cadastro" class="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700">
                  Criar conta grátis
                </a>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  `
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  exibirDemo = !environment.production;
  email = '';
  senha = '';
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  entrar(): void {
    this.erro.set(null);
    if (!this.email.trim() || !this.senha) {
      this.erro.set('Informe seu e-mail e sua senha.');
      return;
    }
    this.carregando.set(true);
    this.auth.login(this.email.trim(), this.senha).subscribe({
      next: () => {
        this.carregando.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.carregando.set(false);
        this.erro.set(extrairMensagemErro(err, 'E-mail ou senha incorretos.'));
      }
    });
  }

  preencherDemo(): void {
    if (!this.exibirDemo || this.carregando()) return;
    this.email = 'demo@agendafacil.com';
    this.senha = 'demo123';
    this.entrar();
  }
}
