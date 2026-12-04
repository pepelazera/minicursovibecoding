import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, ClienteDetalhe, StatusAgendamento } from '../../core/models/api.models';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  emailValido,
  extrairMensagemErro,
  formatarDataBrCompleta,
  formatarMoeda,
  formatarTelefone
} from '../../shared/utils/format.utils';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-5">
      <!-- Topo -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900">{{ auth.rotuloPlural() }}</h1>
          <p class="text-xs sm:text-sm text-slate-500">
            Cadastro rápido e histórico completo de atendimentos
          </p>
        </div>

        <button
          type="button"
          (click)="abrirNovo()"
          class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm self-start sm:self-auto cursor-pointer"
        >
          + Novo {{ auth.rotuloSingularMin() }}
        </button>
      </div>

      <!-- Busca -->
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 flex gap-2">
        <input
          type="text"
          [(ngModel)]="termoBusca"
          (ngModelChange)="buscar()"
          [placeholder]="'Buscar ' + auth.rotuloSingularMin() + ' por nome ou telefone...'"
          class="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-blue-500 outline-none"
        />
        @if (termoBusca) {
          <button
            type="button"
            (click)="termoBusca = ''; buscar()"
            class="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Limpar
          </button>
        }
      </div>

      @if (carregando()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
          }
        </div>
      } @else if (erro()) {
        <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <span class="text-sm">{{ erro() }}</span>
          <button
            type="button"
            (click)="buscar()"
            class="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      } @else if (clientes().length === 0) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p class="text-base font-semibold text-slate-700">
            Nenhum {{ auth.rotuloSingularMin() }} encontrado
          </p>
          <p class="text-xs text-slate-500 mt-1">
            Cadastre seus {{ auth.rotuloPluralMin() }} para agilizar os próximos agendamentos.
          </p>
          <button
            type="button"
            (click)="abrirNovo()"
            class="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            + Cadastrar {{ auth.rotuloSingularMin() }}
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          @for (c of clientes(); track c.id) {
            <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-blue-300 transition shadow-2xs">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="text-base font-bold text-slate-900 truncate">{{ c.nome }}</h2>
                  <p class="text-xs font-medium text-slate-600 mt-0.5">{{ formatarTelefone(c.telefone) }}</p>
                  @if (c.email) {
                    <p class="text-xs text-slate-400 truncate">{{ c.email }}</p>
                  }
                  @if (c.observacoes) {
                    <p class="text-xs text-slate-500 italic mt-1 line-clamp-2">{{ c.observacoes }}</p>
                  }
                </div>

                <button
                  type="button"
                  (click)="modalAgendamento.abrirNovo({ clienteIdPreSelecionado: c.id })"
                  class="shrink-0 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer"
                >
                  + Agendar
                </button>
              </div>

              <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  (click)="verHistorico(c.id)"
                  class="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Ver histórico de agendamentos
                </button>
                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    (click)="abrirEdicao(c)"
                    class="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    (click)="excluir(c)"
                    class="font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Modal Cadastro / Edição de Cliente -->
      @if (modalFormAberto()) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4">
          <div class="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-bold text-slate-900">
                {{ editandoId() ? 'Editar ' + auth.rotuloSingularMin() : 'Novo ' + auth.rotuloSingularMin() }}
              </h2>
              <button type="button" (click)="modalFormAberto.set(false)" aria-label="Fechar modal" class="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
            </div>

            <form (ngSubmit)="salvar()" class="space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  [(ngModel)]="formNome"
                  name="formNome"
                  class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                <input
                  type="text"
                  required
                  [(ngModel)]="formTelefone"
                  name="formTelefone"
                  placeholder="(11) 99999-0000"
                  class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">E-mail *</label>
                <input
                  type="email"
                  required
                  [(ngModel)]="formEmail"
                  name="formEmail"
                  class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Observações (opcional)</label>
                <textarea
                  rows="3"
                  [(ngModel)]="formObservacoes"
                  name="formObservacoes"
                  placeholder="Preferências, anotações importantes..."
                  class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none resize-none"
                ></textarea>
              </div>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  (click)="modalFormAberto.set(false)"
                  class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Drawer / Modal de Histórico do Cliente -->
      @if (detalheSelecionado(); as det) {
        <div class="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <div class="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col">
            <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 class="text-lg font-bold text-slate-900">{{ det.nome }}</h2>
                <p class="text-xs text-slate-500">{{ formatarTelefone(det.telefone) }}{{ det.email ? ' • ' + det.email : '' }}</p>
              </div>
              <button
                type="button"
                (click)="detalheSelecionado.set(null)"
                aria-label="Fechar histórico"
                class="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div class="p-5 overflow-y-auto flex-1 space-y-4">
              @if (det.observacoes) {
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>Observações:</strong> {{ det.observacoes }}
                </div>
              }

              <div class="flex items-center justify-between">
                <h3 class="text-sm font-bold text-slate-800">
                  Histórico de agendamentos ({{ det.historicoAgendamentos.length }})
                </h3>
                <button
                  type="button"
                  (click)="agendarDoDetalhe(det.id)"
                  class="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  + Novo agendamento
                </button>
              </div>

              @if (det.historicoAgendamentos.length === 0) {
                <p class="text-sm text-slate-500 py-8 text-center">
                  Ainda não há agendamentos registrados para este {{ auth.rotuloSingularMin() }}.
                </p>
              } @else {
                <div class="space-y-2.5">
                  @for (ag of det.historicoAgendamentos; track ag.id) {
                    <div class="p-3.5 rounded-xl border border-slate-200 space-y-1">
                      <div class="flex items-center justify-between">
                        <span class="text-xs font-bold text-slate-700">
                          {{ formatarDataBrCompleta(ag.data) }} • {{ ag.horarioInicio }}
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" [class]="badgeStatus(ag.status)">
                          {{ ag.status === 'AGENDADO' ? 'Agendado' : ag.status === 'CONCLUIDO' ? 'Concluído' : 'Desmarcado' }}
                        </span>
                      </div>
                      <p class="text-sm font-semibold text-slate-900">
                        {{ ag.servicoNome }}
                        @if (ag.servicoPreco !== null) {
                          <span class="text-xs font-normal text-slate-500">({{ formatarMoeda(ag.servicoPreco) }})</span>
                        }
                      </p>
                      @if (ag.motivoCancelamento) {
                        <p class="text-xs text-slate-500">Motivo: {{ ag.motivoCancelamento }}</p>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ClientesComponent {
  readonly auth = inject(AuthService);
  readonly modalAgendamento = inject(AgendamentoModalService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly formatarDataBrCompleta = formatarDataBrCompleta;
  readonly formatarMoeda = formatarMoeda;
  readonly formatarTelefone = formatarTelefone;

  readonly clientes = signal<Cliente[]>([]);
  readonly detalheSelecionado = signal<ClienteDetalhe | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  termoBusca = '';

  readonly modalFormAberto = signal(false);
  readonly editandoId = signal<number | null>(null);
  formNome = '';
  formTelefone = '';
  formEmail = '';
  formObservacoes = '';

  constructor() {
    effect(() => {
      this.api.versaoDados();
      this.buscar();
    });
  }

  buscar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.api.listarClientes(this.termoBusca.trim() || undefined).subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        this.carregando.set(false);
      },
      error: (err) => {
        this.carregando.set(false);
        this.erro.set(extrairMensagemErro(err));
      }
    });
  }

  abrirNovo(): void {
    this.editandoId.set(null);
    this.formNome = '';
    this.formTelefone = '';
    this.formEmail = '';
    this.formObservacoes = '';
    this.modalFormAberto.set(true);
  }

  abrirEdicao(c: Cliente): void {
    this.editandoId.set(c.id);
    this.formNome = c.nome;
    this.formTelefone = formatarTelefone(c.telefone);
    this.formEmail = c.email ?? '';
    this.formObservacoes = c.observacoes ?? '';
    this.modalFormAberto.set(true);
  }

  salvar(): void {
    if (!this.formNome.trim() || !this.formTelefone.trim() || !this.formEmail.trim()) {
      this.toast.mostrar('Informe o nome, o telefone e o e-mail.', 'erro');
      return;
    }
    if (!emailValido(this.formEmail)) {
      this.toast.mostrar('Informe um e-mail válido.', 'erro');
      return;
    }

    const payload = {
      nome: this.formNome.trim(),
      telefone: this.formTelefone.trim(),
      email: this.formEmail.trim(),
      observacoes: this.formObservacoes.trim() || null
    };

    const id = this.editandoId();
    const req$ = id ? this.api.atualizarCliente(id, payload) : this.api.criarCliente(payload);

    req$.subscribe({
      next: () => {
        this.modalFormAberto.set(false);
        this.toast.mostrar(
          id ? `${this.auth.rotuloSingular()} atualizado!` : `${this.auth.rotuloSingular()} cadastrado!`
        );
        this.buscar();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  excluir(c: Cliente): void {
    this.api.excluirCliente(c.id).subscribe({
      next: () => {
        this.toast.mostrar(`${c.nome} removido da lista.`);
        this.buscar();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  verHistorico(id: number): void {
    this.api.obterClienteDetalhe(id).subscribe({
      next: (det) => this.detalheSelecionado.set(det),
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  agendarDoDetalhe(clienteId: number): void {
    this.detalheSelecionado.set(null);
    this.modalAgendamento.abrirNovo({ clienteIdPreSelecionado: clienteId });
  }

  badgeStatus(status: StatusAgendamento): string {
    switch (status) {
      case 'AGENDADO':
        return 'bg-blue-50 text-blue-700';
      case 'CONCLUIDO':
        return 'bg-emerald-50 text-emerald-700';
      case 'DESMARCADO':
        return 'bg-slate-100 text-slate-600';
    }
  }
}
