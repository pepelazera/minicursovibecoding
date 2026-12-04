import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Agendamento, Cliente, Servico } from '../../core/models/api.models';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  emailValido,
  extrairMensagemErro,
  formatarMoeda,
  formatarTelefone,
  hojeIsoNoFuso,
  mesmoNomeCliente,
  normalizarTelefoneBr
} from '../utils/format.utils';

@Component({
  selector: 'app-agendamento-modal',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @if (modalService.contexto(); as ctx) {
      <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4">
        <div class="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col">
          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h2 class="text-lg font-bold text-slate-900">
                @if (ctx.modo === 'CRIAR') { Novo agendamento }
                @else if (ctx.modo === 'EDITAR') { Editar agendamento }
                @else { Reagendar atendimento }
              </h2>
              @if (ctx.modo === 'REAGENDAR' && ctx.agendamento) {
                <p class="text-xs text-slate-500 mt-0.5">
                  {{ ctx.agendamento.clienteNome }} • {{ ctx.agendamento.servicoNome }}
                </p>
              }
            </div>
            <button
              type="button"
              (click)="fechar()"
              class="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Fechar"
            >
              ✕
            </button>
          </div>

          <!-- Body -->
          <form (ngSubmit)="salvar()" class="p-5 overflow-y-auto space-y-4">
            @if (erro()) {
              <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {{ erro() }}
              </div>
            }

            @if (ctx.modo !== 'REAGENDAR') {
              <!-- Seleção ou Cadastro Rápido de Cliente -->
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="text-sm font-semibold text-slate-700">
                    {{ auth.rotuloSingular() }} *
                  </label>
                  <button
                    type="button"
                    (click)="alternarModoNovoCliente()"
                    class="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    {{ cadastrarClienteNaHora() ? 'Selecionar existente' : '+ Cadastrar na hora' }}
                  </button>
                </div>

                @if (!cadastrarClienteNaHora()) {
                  @if (carregandoClientes()) {
                    <div class="py-2.5 px-3.5 rounded-xl border border-slate-200 bg-slate-100 dark:bg-slate-800 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 animate-pulse">
                      Carregando {{ auth.rotuloPluralMin() }}...
                    </div>
                  } @else {
                    <input
                      type="text"
                      [(ngModel)]="buscaCliente"
                      name="buscaCliente"
                      [placeholder]="'Filtrar ' + auth.rotuloSingularMin() + ' por nome ou telefone...'"
                      class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none mb-2"
                    />
                    <select
                      [(ngModel)]="clienteId"
                      name="clienteId"
                      class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                    >
                      <option [ngValue]="null">Selecione um {{ auth.rotuloSingularMin() }}...</option>
                      @for (c of clientesFiltrados(); track c.id) {
                        <option [ngValue]="c.id">{{ c.nome }} — {{ formatarTelefone(c.telefone) }}</option>
                      }
                    </select>
                  }
                } @else {
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                    <div>
                      <label class="block text-xs font-medium text-slate-600 mb-1">Nome *</label>
                      <input
                        type="text"
                        [(ngModel)]="novoClienteNome"
                        name="novoClienteNome"
                        placeholder="Ex: João Mendes"
                        class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-slate-600 mb-1">Telefone / WhatsApp *</label>
                      <input
                        type="text"
                        [(ngModel)]="novoClienteTelefone"
                        name="novoClienteTelefone"
                        placeholder="(11) 99999-0000"
                        class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-xs font-medium text-slate-600 mb-1">E-mail *</label>
                      <input
                        type="email"
                        [(ngModel)]="novoClienteEmail"
                        name="novoClienteEmail"
                        placeholder="Ex: joao@email.com"
                        class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>
                }
              </div>

              <!-- Serviço -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1.5">Serviço *</label>
                @if (carregandoServicos()) {
                  <div class="py-2.5 px-3.5 rounded-xl border border-slate-200 bg-slate-100 dark:bg-slate-800 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 animate-pulse">
                    Carregando serviços...
                  </div>
                } @else if (servicos().length === 0) {
                  <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
                    <span>Cadastre ao menos um serviço antes de agendar.</span>
                    <a routerLink="/configuracoes" (click)="fechar()" class="font-bold underline ml-2">Ir para Serviços</a>
                  </div>
                } @else {
                  <select
                    [(ngModel)]="servicoId"
                    (ngModelChange)="aoTrocarServico($event)"
                    name="servicoId"
                    class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                  >
                    <option [ngValue]="null">Selecione o serviço...</option>
                    @for (s of servicos(); track s.id) {
                      <option [ngValue]="s.id">
                        {{ s.nome }} ({{ s.duracaoMinutos }} min{{ s.preco !== null ? ' • ' + formatarMoeda(s.preco) : '' }})
                      </option>
                    }
                  </select>
                }
              </div>
            }

            <!-- Data, Horário e Duração -->
            <div class="grid grid-cols-3 gap-2.5">
              <div class="col-span-3 sm:col-span-1">
                <label class="block text-sm font-semibold text-slate-700 mb-1.5">Data *</label>
                <input
                  type="date"
                  [(ngModel)]="data"
                  (ngModelChange)="checarConflitos()"
                  name="data"
                  class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
              <div class="col-span-2 sm:col-span-1">
                <label class="block text-sm font-semibold text-slate-700 mb-1.5">Horário *</label>
                <input
                  type="time"
                  [(ngModel)]="horario"
                  (ngModelChange)="checarConflitos()"
                  name="horario"
                  class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
              <div class="col-span-1">
                <label class="block text-sm font-semibold text-slate-700 mb-1.5">Duração (min)</label>
                <input
                  type="number"
                  min="5"
                  step="5"
                  [(ngModel)]="duracaoMinutos"
                  (ngModelChange)="checarConflitos()"
                  name="duracaoMinutos"
                  class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
            </div>

            <!-- Alerta de conflito não-bloqueante -->
            @if (conflitos().length > 0) {
              <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1">
                <div class="font-bold flex items-center gap-1.5">
                  <span>⚠️ Conflito de horário detectado</span>
                </div>
                @for (conf of conflitos(); track conf.id) {
                  <p>
                    Choca com <strong>{{ conf.clienteNome }}</strong> ({{ conf.horarioInicio }} às {{ conf.horarioFim }} — {{ conf.servicoNome }}).
                  </p>
                }
                <p class="text-amber-700 pt-0.5">
                  Se desejar encaixar mesmo assim, basta clicar em confirmar abaixo.
                </p>
              </div>
            }

            @if (ctx.modo !== 'REAGENDAR') {
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1.5">Observação (opcional)</label>
                <textarea
                  rows="2"
                  [(ngModel)]="observacoes"
                  name="observacoes"
                  placeholder="Detalhes rápidos sobre o atendimento..."
                  class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
                ></textarea>
              </div>
            }

            <!-- Footer -->
            <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                (click)="fechar()"
                class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                [disabled]="salvando() || (ctx.modo !== 'REAGENDAR' && carregandoListas())"
                class="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-sm cursor-pointer"
              >
                @if (salvando()) {
                  Salvando...
                } @else if (conflitos().length > 0) {
                  Confirmar mesmo com conflito
                } @else if (ctx.modo === 'REAGENDAR') {
                  Confirmar nova data
                } @else {
                  Salvar agendamento
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class AgendamentoModalComponent {
  readonly modalService = inject(AgendamentoModalService);
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly formatarMoeda = formatarMoeda;
  readonly formatarTelefone = formatarTelefone;

  readonly clientes = signal<Cliente[]>([]);
  readonly servicos = signal<Servico[]>([]);
  readonly conflitos = signal<Agendamento[]>([]);
  readonly carregandoClientes = signal(false);
  readonly carregandoServicos = signal(false);
  readonly carregandoListas = computed(() => this.carregandoClientes() || this.carregandoServicos());
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly cadastrarClienteNaHora = signal(false);

  buscaCliente = '';
  clienteId: number | null = null;
  novoClienteNome = '';
  novoClienteTelefone = '';
  novoClienteEmail = '';
  servicoId: number | null = null;
  data = '';
  horario = '09:00';
  duracaoMinutos = 45;
  observacoes = '';

  constructor() {
    effect(() => {
      const ctx = this.modalService.contexto();
      if (ctx) {
        this.inicializarFormulario();
      }
    });
  }

  clientesFiltrados(): Cliente[] {
    const termo = this.buscaCliente.trim().toLowerCase();
    const lista = this.clientes();
    if (!termo) return lista;
    const digitos = termo.replace(/\D/g, '').replace(/^0(?=[1-9][1-9])/, '');
    return lista.filter(
      (c) =>
        c.nome.toLowerCase().includes(termo) ||
        c.telefone.toLowerCase().includes(termo) ||
        (digitos.length > 0 && c.telefone.replace(/\D/g, '').includes(digitos))
    );
  }

  alternarModoNovoCliente(): void {
    this.cadastrarClienteNaHora.update((v) => !v);
    this.erro.set(null);
  }

  aoTrocarServico(novoServicoId: number | null): void {
    const encontrado = this.servicos().find((s) => s.id === novoServicoId);
    if (encontrado) {
      this.duracaoMinutos = encontrado.duracaoMinutos;
      this.checarConflitos();
    }
  }

  checarConflitos(): void {
    const ctx = this.modalService.contexto();
    if (!ctx || !this.data || !this.horario || !this.duracaoMinutos || this.duracaoMinutos < 5) {
      this.conflitos.set([]);
      return;
    }
    const ignorarId = ctx.agendamento?.id ?? null;
    this.api
      .verificarConflitos({
        data: this.data,
        horario: this.horario,
        duracaoMinutos: this.duracaoMinutos,
        ignorarId
      })
      .subscribe({
        next: (lista) => this.conflitos.set(lista),
        error: () => this.conflitos.set([])
      });
  }

  salvar(): void {
    const ctx = this.modalService.contexto();
    if (!ctx) return;

    this.erro.set(null);
    if (!this.data || !this.horario) {
      this.erro.set('Preencha a data e o horário.');
      return;
    }

    if (ctx.modo === 'REAGENDAR' && ctx.agendamento) {
      this.salvando.set(true);
      this.api
        .reagendarAgendamento(ctx.agendamento.id, {
          data: this.data,
          horario: this.horario,
          duracaoMinutos: this.duracaoMinutos
        })
        .subscribe({
          next: () => {
            this.salvando.set(false);
            this.toast.mostrar('Agendamento reagendado com sucesso!');
            this.api.notificarAtualizacao();
            this.fechar();
          },
          error: (err) => {
            this.salvando.set(false);
            this.erro.set(extrairMensagemErro(err));
          }
        });
      return;
    }

    if (!this.servicoId) {
      this.erro.set('Selecione o serviço.');
      return;
    }

    if (this.cadastrarClienteNaHora()) {
      if (!this.novoClienteNome.trim() || !this.novoClienteTelefone.trim() || !this.novoClienteEmail.trim()) {
        this.erro.set(`Informe o nome, o telefone e o e-mail do ${this.auth.rotuloSingularMin()}.`);
        return;
      }
      if (!emailValido(this.novoClienteEmail)) {
        this.erro.set('Informe um e-mail válido.');
        return;
      }
    } else if (!this.clienteId) {
      this.erro.set(`Selecione um ${this.auth.rotuloSingularMin()} ou cadastre na hora.`);
      return;
    }

    const payload = {
      clienteId: this.cadastrarClienteNaHora() ? null : this.clienteId,
      novoCliente: this.cadastrarClienteNaHora()
        ? {
            nome: this.novoClienteNome.trim(),
            telefone: this.novoClienteTelefone.trim(),
            email: this.novoClienteEmail.trim()
          }
        : null,
      servicoId: this.servicoId,
      data: this.data,
      horario: this.horario,
      duracaoMinutos: this.duracaoMinutos,
      observacoes: this.observacoes.trim() || null
    };

    this.salvando.set(true);
    const req$ =
      ctx.modo === 'EDITAR' && ctx.agendamento
        ? this.api.atualizarAgendamento(ctx.agendamento.id, payload)
        : this.api.criarAgendamento(payload);

    req$.subscribe({
      next: () => {
        this.salvando.set(false);
        this.toast.mostrar(
          ctx.modo === 'EDITAR' ? 'Agendamento atualizado!' : 'Agendamento criado com sucesso!'
        );
        this.api.notificarAtualizacao();
        this.fechar();
      },
      error: (err) => {
        this.salvando.set(false);
        this.erro.set(extrairMensagemErro(err));
      }
    });
  }

  fechar(): void {
    this.modalService.fechar();
  }

  private inicializarFormulario(): void {
    const ctx = this.modalService.contexto();
    if (!ctx) return;

    this.erro.set(null);
    this.conflitos.set([]);
    this.buscaCliente = '';
    const fuso = this.auth.usuario()?.fusoHorario ?? 'America/Sao_Paulo';

    if ((ctx.modo === 'EDITAR' || ctx.modo === 'REAGENDAR') && ctx.agendamento) {
      const ag = ctx.agendamento;
      this.cadastrarClienteNaHora.set(false);
      this.clienteId = ag.clienteId;
      this.servicoId = ag.servicoId;
      this.data = ag.data;
      this.horario = ag.horarioInicio;
      this.duracaoMinutos = ag.duracaoMinutos;
      this.observacoes = ag.observacoes ?? '';
    } else {
      this.data = ctx.dataInicial ?? hojeIsoNoFuso(fuso);
      this.horario = '10:00';
      this.observacoes = ctx.observacoesIniciais ?? '';
      this.clienteId = ctx.clienteIdPreSelecionado ?? null;

      if (!ctx.clienteIdPreSelecionado && ctx.novoClienteNome) {
        this.cadastrarClienteNaHora.set(true);
        this.novoClienteNome = ctx.novoClienteNome;
        this.novoClienteTelefone = ctx.novoClienteTelefone ?? '';
        this.novoClienteEmail = '';
      } else {
        this.cadastrarClienteNaHora.set(false);
        this.novoClienteNome = '';
        this.novoClienteTelefone = '';
        this.novoClienteEmail = '';
      }
    }

    if (ctx.modo !== 'REAGENDAR') {
      this.carregandoClientes.set(true);
      this.carregandoServicos.set(true);
      this.api.listarClientes().subscribe({
        next: (lista) => {
          this.clientes.set(lista);
          this.carregandoClientes.set(false);
          if (this.cadastrarClienteNaHora() && this.novoClienteTelefone) {
            const telefoneProcurado = normalizarTelefoneBr(this.novoClienteTelefone) ?? this.novoClienteTelefone.trim();
            const existente = lista.find(
              (c) =>
                (normalizarTelefoneBr(c.telefone) ?? c.telefone.trim()) === telefoneProcurado &&
                mesmoNomeCliente(c.nome, this.novoClienteNome)
            );
            if (existente) {
              this.cadastrarClienteNaHora.set(false);
              this.clienteId = existente.id;
            }
          }
        },
        error: () => this.carregandoClientes.set(false)
      });
      this.api.listarServicos(true).subscribe({
        next: (lista) => {
          this.servicos.set(lista);
          this.carregandoServicos.set(false);
          if (ctx.modo === 'CRIAR' && lista.length > 0) {
            this.servicoId = lista[0].id;
            this.duracaoMinutos = lista[0].duracaoMinutos;
          }
          this.checarConflitos();
        },
        error: () => this.carregandoServicos.set(false)
      });
    } else {
      this.carregandoClientes.set(false);
      this.carregandoServicos.set(false);
      this.checarConflitos();
    }
  }
}
