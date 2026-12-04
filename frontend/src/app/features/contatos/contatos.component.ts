import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  CanalContato,
  Contato,
  ResumoContatos,
  StatusContato
} from '../../core/models/api.models';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  deslocarMes,
  extrairMensagemErro,
  formatarDataBrCompleta,
  hojeIsoNoFuso,
  mesAtualNoFuso,
  rotuloCanal,
  rotuloMesAno
} from '../../shared/utils/format.utils';

@Component({
  selector: 'app-contatos',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-5">
      <!-- Topo: Título + Seletor de Mês + Botão Novo Contato -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900">Contatos do mês</h1>
          <p class="text-xs sm:text-sm text-slate-500">
            Orçamentos, retornos e negociações que precisam de desfecho
          </p>
        </div>

        <div class="flex items-center gap-2">
          <!-- Seletor de Mês -->
          <div class="flex items-center bg-white border border-slate-200 rounded-xl px-1.5 py-1 shadow-2xs">
            <button
              type="button"
              (click)="mudarMes(-1)"
              class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-bold text-sm cursor-pointer"
              aria-label="Mês anterior"
            >
              ‹
            </button>
            <span class="px-3 text-xs sm:text-sm font-bold text-slate-800 min-w-[140px] text-center">
              {{ rotuloMesAtual() }}
            </span>
            <button
              type="button"
              (click)="mudarMes(1)"
              class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-bold text-sm cursor-pointer"
              aria-label="Próximo mês"
            >
              ›
            </button>
          </div>

          <button
            type="button"
            (click)="abrirNovoContato()"
            class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm shrink-0 cursor-pointer"
          >
            + Novo contato
          </button>
        </div>
      </div>

      <!-- Aviso separado de pendentes de meses anteriores -->
      @if (pendentesAntigos().length > 0) {
        <div class="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-3">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span class="text-base">⚠️</span>
              <div>
                <p class="text-sm font-bold text-amber-950">
                  {{ pendentesAntigos().length }} {{ pendentesAntigos().length === 1 ? 'contato pendente de meses anteriores' : 'contatos pendentes de meses anteriores' }}
                </p>
                <p class="text-xs text-amber-800">
                  Não deixe essas conversas antigas sem resposta.
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="mostrarAntigos.set(!mostrarAntigos())"
              class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              {{ mostrarAntigos() ? 'Ocultar antigos' : 'Resolver antigos' }}
            </button>
          </div>

          @if (mostrarAntigos()) {
            <div class="space-y-2 pt-1">
              @for (ant of pendentesAntigos(); track ant.id) {
                <div class="bg-white rounded-xl border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-sm font-bold text-slate-900">{{ ant.nome }}</span>
                      <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                        {{ rotuloCanal(ant.canal) }}
                      </span>
                      <span class="text-xs text-slate-500">em {{ formatarDataBrCompleta(ant.dataLocal) }}</span>
                    </div>
                    <p class="text-xs text-slate-700 mt-0.5">{{ ant.assunto }} • {{ ant.telefone }}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      (click)="trocarStatusRapido(ant, 'CONCLUIDO')"
                      class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      ✓ Concluído
                    </button>
                    <button
                      type="button"
                      (click)="iniciarMalSucedido(ant)"
                      class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      ✕ Mal-sucedido
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }

      <!-- Três Contadores Grandes Clicáveis + Total e Taxa de Sucesso -->
      @if (resumo(); as r) {
        <div class="space-y-2.5">
          <div class="grid grid-cols-3 gap-2.5 sm:gap-4">
            <button
              type="button"
              (click)="alternarFiltroStatus('PENDENTE')"
              class="text-left p-4 sm:p-5 rounded-2xl border transition cursor-pointer"
              [class]="filtroStatus() === 'PENDENTE'
                ? 'bg-amber-50 border-2 border-amber-500 ring-2 ring-amber-100'
                : 'bg-white border-slate-200 hover:border-amber-300'"
            >
              <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                Pendentes
              </span>
              <p class="text-2xl sm:text-3xl font-bold text-amber-700 mt-2">{{ r.pendentes }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5 hidden sm:block">Clique para filtrar</p>
            </button>

            <button
              type="button"
              (click)="alternarFiltroStatus('CONCLUIDO')"
              class="text-left p-4 sm:p-5 rounded-2xl border transition cursor-pointer"
              [class]="filtroStatus() === 'CONCLUIDO'
                ? 'bg-emerald-50 border-2 border-emerald-500 ring-2 ring-emerald-100'
                : 'bg-white border-slate-200 hover:border-emerald-300'"
            >
              <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                Concluídos
              </span>
              <p class="text-2xl sm:text-3xl font-bold text-emerald-700 mt-2">{{ r.concluidos }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5 hidden sm:block">Clique para filtrar</p>
            </button>

            <button
              type="button"
              (click)="alternarFiltroStatus('MAL_SUCEDIDO')"
              class="text-left p-4 sm:p-5 rounded-2xl border transition cursor-pointer"
              [class]="filtroStatus() === 'MAL_SUCEDIDO'
                ? 'bg-rose-50 border-2 border-rose-500 ring-2 ring-rose-100'
                : 'bg-white border-slate-200 hover:border-rose-300'"
            >
              <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                Mal-sucedidos
              </span>
              <p class="text-2xl sm:text-3xl font-bold text-rose-700 mt-2">{{ r.malSucedidos }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5 hidden sm:block">Clique para filtrar</p>
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm">
            <div class="flex items-center gap-4">
              <span class="text-slate-600">Total no mês: <strong class="text-slate-900">{{ r.total }}</strong></span>
              <span class="text-slate-300">|</span>
              <span class="text-slate-600">
                Taxa de sucesso: <strong class="text-emerald-700">{{ r.taxaSucesso }}%</strong>
                <span class="text-xs text-slate-400 ml-1">(concluídos / finalizados)</span>
              </span>
            </div>

            @if (filtroStatus()) {
              <button
                type="button"
                (click)="filtroStatus.set(null)"
                class="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Limpar filtro ({{ filtroStatus() }})
              </button>
            }
          </div>
        </div>
      }

      <!-- Lista de Contatos -->
      @if (carregando()) {
        <div class="space-y-3">
          @for (i of [1, 2, 3]; track i) {
            <div class="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
          }
        </div>
      } @else if (erro()) {
        <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <span class="text-sm">{{ erro() }}</span>
          <button
            type="button"
            (click)="carregar()"
            class="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      } @else if (contatos().length === 0) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p class="text-base font-semibold text-slate-700">Nenhum contato encontrado neste período</p>
          <p class="text-xs text-slate-500 mt-1">
            Registre pedidos de orçamento, conversas de WhatsApp ou retornos pendentes.
          </p>
          <button
            type="button"
            (click)="abrirNovoContato()"
            class="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            + Registrar contato
          </button>
        </div>
      } @else {
        <div class="space-y-3">
          @for (c of contatos(); track c.id) {
            <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div class="space-y-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold" [class]="badgeStatus(c.status)">
                      {{ rotuloStatus(c.status) }}
                    </span>
                    <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                      {{ rotuloCanal(c.canal) }}
                    </span>
                    <span class="text-xs text-slate-400">{{ c.dataFormatada }}</span>
                  </div>

                  <h3 class="text-base font-bold text-slate-900">{{ c.nome }}</h3>
                  <p class="text-sm text-slate-700">{{ c.assunto }}</p>
                  <p class="text-xs text-slate-500">{{ c.telefone }}</p>

                  @if (c.observacoes) {
                    <p class="text-xs text-slate-500 italic pt-0.5">{{ c.observacoes }}</p>
                  }
                  @if (c.status === 'MAL_SUCEDIDO' && c.motivoInsucesso) {
                    <p class="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg inline-block mt-1">
                      Motivo: {{ c.motivoInsucesso }}
                    </p>
                  }
                </div>

                <!-- Ações de 1 clique -->
                <div class="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  @if (c.status === 'CONCLUIDO') {
                    <button
                      type="button"
                      (click)="criarAgendamentoAPartirDoContato(c)"
                      class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer"
                    >
                      + Criar agendamento
                    </button>
                  }

                  @if (c.status !== 'PENDENTE') {
                    <button
                      type="button"
                      (click)="trocarStatusRapido(c, 'PENDENTE')"
                      class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                    >
                      Pendente
                    </button>
                  }
                  @if (c.status !== 'CONCLUIDO') {
                    <button
                      type="button"
                      (click)="trocarStatusRapido(c, 'CONCLUIDO')"
                      class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer"
                    >
                      ✓ Concluir
                    </button>
                  }
                  @if (c.status !== 'MAL_SUCEDIDO') {
                    <button
                      type="button"
                      (click)="iniciarMalSucedido(c)"
                      class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      ✕ Mal-sucedido
                    </button>
                  }

                  <button
                    type="button"
                    (click)="abrirEdicaoContato(c)"
                    class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium cursor-pointer"
                  >
                    Editar
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Modal Criar / Editar Contato -->
      @if (modalContatoAberto()) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4">
          <div class="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col">
            <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 class="text-lg font-bold text-slate-900">
                {{ contatoEditandoId() ? 'Editar contato' : 'Novo contato' }}
              </h2>
              <button type="button" (click)="modalContatoAberto.set(false)" aria-label="Fechar modal de contato" class="p-2 text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
            </div>

            <form (ngSubmit)="salvarContato()" class="p-5 overflow-y-auto space-y-3.5">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Nome *</label>
                  <input
                    type="text"
                    required
                    [(ngModel)]="formNome"
                    name="formNome"
                    placeholder="Nome do interessado"
                    class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Telefone *</label>
                  <input
                    type="text"
                    required
                    [(ngModel)]="formTelefone"
                    name="formTelefone"
                    placeholder="(11) 99999-0000"
                    class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Canal *</label>
                  <select
                    [(ngModel)]="formCanal"
                    name="formCanal"
                    class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="LIGACAO">Ligação</option>
                    <option value="INSTAGRAM">Instagram</option>
                    <option value="EMAIL">E-mail</option>
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Data do contato *</label>
                  <input
                    type="date"
                    required
                    [(ngModel)]="formDataContato"
                    name="formDataContato"
                    class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Assunto *</label>
                <input
                  type="text"
                  required
                  [(ngModel)]="formAssunto"
                  name="formAssunto"
                  placeholder="Ex: Orçamento pacote mensal / Dúvida de horário"
                  class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  [(ngModel)]="formStatus"
                  name="formStatus"
                  class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-blue-500 outline-none"
                >
                  <option value="PENDENTE">Pendente</option>
                  <option value="CONCLUIDO">Concluído</option>
                  <option value="MAL_SUCEDIDO">Mal-sucedido</option>
                </select>
              </div>

              @if (formStatus === 'MAL_SUCEDIDO') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Motivo do insucesso (opcional)</label>
                  <input
                    type="text"
                    [(ngModel)]="formMotivoInsucesso"
                    name="formMotivoInsucesso"
                    placeholder="Ex: Achou caro / Sem agenda disponível"
                    class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>
              }

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Observações (opcional)</label>
                <textarea
                  rows="2"
                  [(ngModel)]="formObservacoes"
                  name="formObservacoes"
                  class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none resize-none"
                ></textarea>
              </div>

              <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  (click)="modalContatoAberto.set(false)"
                  class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Salvar contato
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Mini-modal Motivo Mal-Sucedido -->
      @if (contatoParaMalSucedido(); as alvo) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div class="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 class="text-base font-bold text-slate-900">Marcar contato como mal-sucedido</h3>
              <p class="text-xs text-slate-500 mt-0.5">{{ alvo.nome }} — {{ alvo.assunto }}</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Motivo (opcional)</label>
              <input
                type="text"
                [(ngModel)]="motivoMalSucedidoRapido"
                placeholder="Ex: Parou de responder / Sem disponibilidade"
                class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
              />
            </div>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                (click)="contatoParaMalSucedido.set(null)"
                class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmarMalSucedido()"
                class="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ContatosComponent {
  readonly auth = inject(AuthService);
  readonly modalAgendamento = inject(AgendamentoModalService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly rotuloCanal = rotuloCanal;
  readonly formatarDataBrCompleta = formatarDataBrCompleta;

  readonly mesSelecionado = signal(
    mesAtualNoFuso(this.auth.usuario()?.fusoHorario ?? 'America/Sao_Paulo')
  );
  readonly filtroStatus = signal<StatusContato | null>(null);
  readonly resumo = signal<ResumoContatos | null>(null);
  readonly contatos = signal<Contato[]>([]);
  readonly pendentesAntigos = signal<Contato[]>([]);
  readonly mostrarAntigos = signal(false);

  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly modalContatoAberto = signal(false);
  readonly contatoEditandoId = signal<number | null>(null);
  formClienteId: number | null = null;
  formNome = '';
  formTelefone = '';
  formCanal: CanalContato = 'WHATSAPP';
  formAssunto = '';
  formObservacoes = '';
  formDataContato = '';
  formStatus: StatusContato = 'PENDENTE';
  formMotivoInsucesso = '';

  readonly contatoParaMalSucedido = signal<Contato | null>(null);
  motivoMalSucedidoRapido = '';

  readonly rotuloMesAtual = computed(() => rotuloMesAno(this.mesSelecionado()));

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const st = params.get('status');
      if (st === 'PENDENTE' || st === 'CONCLUIDO' || st === 'MAL_SUCEDIDO') {
        this.filtroStatus.set(st);
      }
      if (params.get('antigos') === '1') {
        this.mostrarAntigos.set(true);
      }
    });

    effect(() => {
      this.api.versaoDados();
      this.mesSelecionado();
      this.filtroStatus();
      this.carregar();
    });
  }

  mudarMes(delta: number): void {
    this.mesSelecionado.update((m) => deslocarMes(m, delta));
  }

  alternarFiltroStatus(status: StatusContato): void {
    this.filtroStatus.update((atual) => (atual === status ? null : status));
  }

  carregar(): void {
    const mes = this.mesSelecionado();
    const status = this.filtroStatus();
    this.carregando.set(true);
    this.erro.set(null);

    this.api.obterResumoContatos(mes).subscribe({
      next: (r) => this.resumo.set(r)
    });

    this.api.listarContatosPendentesAntigos().subscribe({
      next: (ant) => this.pendentesAntigos.set(ant)
    });

    this.api.listarContatos(mes, status).subscribe({
      next: (lista) => {
        this.contatos.set(lista);
        this.carregando.set(false);
      },
      error: (err) => {
        this.carregando.set(false);
        this.erro.set(extrairMensagemErro(err));
      }
    });
  }

  trocarStatusRapido(c: Contato, novoStatus: StatusContato): void {
    this.api.alterarStatusContato(c.id, novoStatus).subscribe({
      next: () => {
        this.toast.mostrar(`Status de ${c.nome} atualizado!`);
        this.api.notificarAtualizacao();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  iniciarMalSucedido(c: Contato): void {
    this.motivoMalSucedidoRapido = '';
    this.contatoParaMalSucedido.set(c);
  }

  confirmarMalSucedido(): void {
    const alvo = this.contatoParaMalSucedido();
    if (!alvo) return;
    const motivo = this.motivoMalSucedidoRapido.trim();
    this.contatoParaMalSucedido.set(null);

    this.api.alterarStatusContato(alvo.id, 'MAL_SUCEDIDO', motivo).subscribe({
      next: () => {
        this.toast.mostrar('Contato marcado como mal-sucedido.', 'info');
        this.api.notificarAtualizacao();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  criarAgendamentoAPartirDoContato(c: Contato): void {
    this.modalAgendamento.abrirNovo({
      clienteIdPreSelecionado: c.clienteId,
      novoClienteNome: c.nome,
      novoClienteTelefone: c.telefone,
      observacoesIniciais: c.assunto
    });
  }

  abrirNovoContato(): void {
    const fuso = this.auth.usuario()?.fusoHorario ?? 'America/Sao_Paulo';
    this.contatoEditandoId.set(null);
    this.formClienteId = null;
    this.formNome = '';
    this.formTelefone = '';
    this.formCanal = 'WHATSAPP';
    this.formAssunto = '';
    this.formObservacoes = '';
    this.formDataContato = hojeIsoNoFuso(fuso);
    this.formStatus = 'PENDENTE';
    this.formMotivoInsucesso = '';
    this.modalContatoAberto.set(true);
  }

  abrirEdicaoContato(c: Contato): void {
    this.contatoEditandoId.set(c.id);
    this.formClienteId = c.clienteId;
    this.formNome = c.nome;
    this.formTelefone = c.telefone;
    this.formCanal = c.canal;
    this.formAssunto = c.assunto;
    this.formObservacoes = c.observacoes ?? '';
    this.formDataContato = c.dataLocal;
    this.formStatus = c.status;
    this.formMotivoInsucesso = c.motivoInsucesso ?? '';
    this.modalContatoAberto.set(true);
  }

  salvarContato(): void {
    if (!this.formNome.trim() || !this.formTelefone.trim() || !this.formAssunto.trim() || !this.formDataContato) {
      this.toast.mostrar('Preencha nome, telefone, data e assunto.', 'erro');
      return;
    }

    const payload = {
      clienteId: this.formClienteId,
      nome: this.formNome.trim(),
      telefone: this.formTelefone.trim(),
      canal: this.formCanal,
      assunto: this.formAssunto.trim(),
      observacoes: this.formObservacoes.trim() || null,
      dataContato: this.formDataContato,
      status: this.formStatus,
      motivoInsucesso: this.formStatus === 'MAL_SUCEDIDO' ? this.formMotivoInsucesso.trim() || null : null
    };

    const id = this.contatoEditandoId();
    const req$ = id ? this.api.atualizarContato(id, payload) : this.api.criarContato(payload);

    req$.subscribe({
      next: () => {
        this.modalContatoAberto.set(false);
        this.toast.mostrar(id ? 'Contato atualizado!' : 'Contato registrado!');
        this.api.notificarAtualizacao();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  badgeStatus(status: StatusContato): string {
    switch (status) {
      case 'PENDENTE':
        return 'bg-amber-100 text-amber-800';
      case 'CONCLUIDO':
        return 'bg-emerald-100 text-emerald-800';
      case 'MAL_SUCEDIDO':
        return 'bg-rose-100 text-rose-800';
    }
  }

  rotuloStatus(status: StatusContato): string {
    switch (status) {
      case 'PENDENTE':
        return 'Pendente';
      case 'CONCLUIDO':
        return 'Concluído';
      case 'MAL_SUCEDIDO':
        return 'Mal-sucedido';
    }
  }
}
