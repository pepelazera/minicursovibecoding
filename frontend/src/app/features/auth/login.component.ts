import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { extrairMensagemErro } from '../../shared/utils/format.utils';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div class="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div class="mx-auto w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
          AF
        </div>
        <h1 class="mt-4 text-2xl font-bold tracking-tight text-slate-900">Agenda Fácil</h1>
        <p class="mt-1 text-sm text-slate-500">
          Gestão rápida de agenda e contatos para o seu negócio
        </p>
      </div>

      <div class="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div class="bg-white py-7 px-5 shadow-sm rounded-2xl border border-slate-200 sm:px-8">
          @if (erro()) {
            <div class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {{ erro() }}
            </div>
          }

          <form (ngSubmit)="entrar()" class="space-y-4">
            <div>
              <label for="email" class="block text-sm font-semibold text-slate-700 mb-1">E-mail</label>
              <input
                id="email"
                type="email"
                required
                [(ngModel)]="email"
                name="email"
                placeholder="seu@email.com"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>

            <div>
              <label for="senha" class="block text-sm font-semibold text-slate-700 mb-1">Senha</label>
              <input
                id="senha"
                type="password"
                required
                [(ngModel)]="senha"
                name="senha"
                placeholder="••••••"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>

            <button
              type="submit"
              [disabled]="carregando()"
              class="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              {{ carregando() ? 'Entrando...' : 'Entrar' }}
            </button>
          </form>

          <div class="mt-5 pt-5 border-t border-slate-100 space-y-3">
            <button
              type="button"
              (click)="preencherDemo()"
              class="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs transition cursor-pointer"
            >
              Usar conta de demonstração (demo&#64;agendafacil.com)
            </button>

            <p class="text-center text-sm text-slate-600">
              Ainda não tem conta?
              <a routerLink="/cadastro" class="font-semibold text-blue-600 hover:text-blue-700">
                Criar conta grátis
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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
    this.email = 'demo@agendafacil.com';
    this.senha = 'demo123';
    this.entrar();
  }
}
