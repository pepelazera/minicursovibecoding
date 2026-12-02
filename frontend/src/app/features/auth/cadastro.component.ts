import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RotuloCliente } from '../../core/models/api.models';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle.component';
import { AuthService } from '../../core/services/auth.service';
import { extrairMensagemErro } from '../../shared/utils/format.utils';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [FormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <div class="relative min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div class="absolute top-4 right-4"><app-theme-toggle /></div>
      <div class="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div class="mx-auto w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
          AF
        </div>
        <h1 class="mt-4 text-2xl font-bold tracking-tight text-slate-900">Crie sua conta</h1>
        <p class="mt-1 text-sm text-slate-500">Configure sua agenda em menos de 1 minuto</p>
      </div>

      <div class="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div class="bg-white py-7 px-5 shadow-sm rounded-2xl border border-slate-200 sm:px-8">
          @if (erro()) {
            <div class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {{ erro() }}
            </div>
          }

          <form (ngSubmit)="cadastrar()" class="space-y-4">
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Seu nome *</label>
              <input
                type="text"
                required
                [(ngModel)]="nome"
                name="nome"
                placeholder="Ex: Dra. Juliana Costa"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Nome do negócio *</label>
              <input
                type="text"
                required
                [(ngModel)]="nomeNegocio"
                name="nomeNegocio"
                placeholder="Ex: Consultório Odonto Vida / Barbearia Central"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Como você chama quem atende?</label>
              <div class="grid grid-cols-3 gap-2">
                @for (op of opcoesRotulo; track op.valor) {
                  <button
                    type="button"
                    (click)="rotuloCliente = op.valor"
                    [class]="rotuloCliente === op.valor
                      ? 'py-2 px-3 rounded-xl border-2 border-blue-600 bg-blue-50 text-blue-700 font-semibold text-xs cursor-pointer'
                      : 'py-2 px-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium text-xs cursor-pointer'"
                  >
                    {{ op.texto }}
                  </button>
                }
              </div>
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">E-mail *</label>
              <input
                type="email"
                required
                [(ngModel)]="email"
                name="email"
                placeholder="voce@exemplo.com"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Senha (mínimo 6 caracteres) *</label>
              <input
                type="password"
                required
                minlength="6"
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
              {{ carregando() ? 'Criando conta...' : 'Começar agora' }}
            </button>
          </form>

          <p class="mt-5 text-center text-sm text-slate-600">
            Já possui conta?
            <a routerLink="/login" class="font-semibold text-blue-600 hover:text-blue-700">Fazer login</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class CadastroComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  nome = '';
  nomeNegocio = '';
  email = '';
  senha = '';
  rotuloCliente: RotuloCliente = 'CLIENTE';

  readonly opcoesRotulo: { valor: RotuloCliente; texto: string }[] = [
    { valor: 'CLIENTE', texto: 'Cliente' },
    { valor: 'PACIENTE', texto: 'Paciente' },
    { valor: 'ALUNO', texto: 'Aluno' }
  ];

  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  cadastrar(): void {
    this.erro.set(null);
    if (!this.nome.trim() || !this.nomeNegocio.trim() || !this.email.trim() || this.senha.length < 6) {
      this.erro.set('Preencha todos os campos obrigatórios (senha mínima de 6 caracteres).');
      return;
    }

    this.carregando.set(true);
    this.auth
      .cadastrar({
        nome: this.nome.trim(),
        nomeNegocio: this.nomeNegocio.trim(),
        email: this.email.trim(),
        senha: this.senha,
        fusoHorario: 'America/Sao_Paulo',
        rotuloCliente: this.rotuloCliente
      })
      .subscribe({
        next: () => {
          this.carregando.set(false);
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.carregando.set(false);
          this.erro.set(extrairMensagemErro(err));
        }
      });
  }
}
