import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Agendamento, ContatosMesGraficoItem, DashboardResumo } from '../../core/models/api.models';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extrairMensagemErro } from '../../shared/utils/format.utils';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="space-y-6">
      <!-- Cabeçalho -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900">
            Olá, {{ primeiroNome() }}
          </h1>
          <p class="text-sm text-slate-500">
            Resumo rápido de {{ auth.usuario()?.nomeNegocio }}
          </p>
        </div>
        <button
          type="button"
          (click)="modalAgendamento.abrirNovo()"
          class="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <span>+ Novo agendamento</span>
        </button>
      </div>

      <!-- Carregando -->
      @if (carregando()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-28 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse">
              <div class="h-3 w-24 bg-slate-200 rounded mb-3"></div>
              <div class="h-7 w-16 bg-slate-200 rounded"></div>
            </div>
          }
        </div>
      } @else if (erro()) {
        <!-- Estado de Erro -->
        <div class="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p class="font-semibold text-sm">Erro ao carregar o resumo</p>
            <p class="text-xs text-rose-700 mt-0.5">{{ erro() }}</p>
          </div>
          <button
            type="button"
            (click)="carregar()"
            class="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      } @else {
        @if (resumo(); as r) {
        <!-- Avisos importantes (Sem baixa & Contatos pendentes antigos) -->
        @if (r.agendamentosSemBaixa > 0 || r.contatosPendentesAntigos > 0) {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            @if (r.agendamentosSemBaixa > 0) {
              <div class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-100">
                <div class="flex items-start gap-3">
                  <span class="text-lg leading-none mt-0.5">⚠️</span>
                  <div>
                    <p class="text-sm font-bold">
                      Você tem {{ r.agendamentosSemBaixa }} {{ r.agendamentosSemBaixa === 1 ? 'agendamento sem baixa' : 'agendamentos sem baixa' }}
                    </p>
                    <p class="text-xs text-amber-800 dark:text-amber-200/90 mt-0.5">
                      Atendimentos de semanas passadas que continuam como agendados.
                    </p>
                  </div>
                </div>
                <a
                  routerLink="/agenda"
                  [queryParams]="{ semBaixa: '1' }"
                  class="shrink-0 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm"
                >
                  Resolver
                </a>
              </div>
            }

            @if (r.contatosPendentesAntigos > 0) {
              <div class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-100">
                <div class="flex items-start gap-3">
                  <span class="text-lg leading-none mt-0.5">💬</span>
                  <div>
                    <p class="text-sm font-bold">
                      {{ r.contatosPendentesAntigos }} {{ r.contatosPendentesAntigos === 1 ? 'contato pendente de meses anteriores' : 'contatos pendentes de meses anteriores' }}
                    </p>
                    <p class="text-xs text-amber-800 dark:text-amber-200/90 mt-0.5">
                      Conversas antigas aguardando retorno ou desfecho.
                    </p>
                  </div>
                </div>
                <a
                  routerLink="/contatos"
                  [queryParams]="{ antigos: '1' }"
                  class="shrink-0 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm"
                >
                  Ver lista
                </a>
              </div>
            }
          </div>
        }

        <!-- Cards Principais de Agenda -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <a routerLink="/agenda" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:border-blue-300 transition shadow-sm">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              Hoje
            </span>
            <p class="mt-3 text-2xl sm:text-3xl font-bold text-slate-900">{{ r.agendamentosHojeTotal }}</p>
            <p class="text-xs text-slate-500 mt-1">agendamentos ativos hoje</p>
          </a>

          <a routerLink="/agenda" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:border-blue-300 transition shadow-sm">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              Esta semana
            </span>
            <p class="mt-3 text-2xl sm:text-3xl font-bold text-slate-900">{{ r.restantesNaSemana }}</p>
            <p class="text-xs text-slate-500 mt-1">restantes na semana</p>
          </a>

          <a [routerLink]="['/agenda']" [queryParams]="{ aba: 'fila' }" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:border-blue-300 transition shadow-sm">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
              Fila de espera
            </span>
            <p class="mt-3 text-2xl sm:text-3xl font-bold text-slate-900">{{ r.totalFilaEspera }}</p>
            <p class="text-xs text-slate-500 mt-1">próximas semanas</p>
          </a>

          <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              Balanço do mês
            </span>
            <div class="mt-3 flex items-baseline gap-3">
              <div>
                <span class="text-2xl sm:text-3xl font-bold text-emerald-600">{{ r.concluidosNoMes }}</span>
                <span class="text-xs text-slate-500 ml-1">concl.</span>
              </div>
              <span class="text-slate-300">/</span>
              <div>
                <span class="text-xl sm:text-2xl font-bold text-slate-500">{{ r.desmarcadosNoMes }}</span>
                <span class="text-xs text-slate-500 ml-1">desm.</span>
              </div>
            </div>
            <p class="text-xs text-slate-500 mt-1">concluídos vs desmarcados</p>
          </div>
        </div>

        <!-- Grid: Agenda de Hoje + Contatos do Mês -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Próximos horários de Hoje -->
          <section class="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col">
            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 class="text-base font-bold text-slate-900">Agenda de hoje</h2>
                <p class="text-xs text-slate-500">Horários ativos do dia</p>
              </div>
              <a routerLink="/agenda" class="text-xs font-semibold text-blue-600 hover:text-blue-700">
                Ver semana completa →
              </a>
            </div>

            <div class="p-4 sm:p-5 flex-1">
              @if (r.proximosHoje.length === 0) {
                <div class="py-8 text-center">
                  <p class="text-sm font-medium text-slate-600">Nenhum agendamento ativo para hoje.</p>
                  <button
                    type="button"
                    (click)="modalAgendamento.abrirNovo()"
                    class="mt-3 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold cursor-pointer"
                  >
                    + Agendar atendimento hoje
                  </button>
                </div>
              } @else {
                <div class="space-y-2.5">
                  @for (ag of r.proximosHoje; track ag.id) {
                    <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition">
                      <div class="flex items-center gap-3.5 min-w-0">
                        <div class="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-sm shrink-0 text-center min-w-[60px]">
                          {{ ag.horarioInicio }}
                        </div>
                        <div class="min-w-0">
                          <div class="flex items-center gap-2 flex-wrap">
                            <p class="text-sm font-semibold text-slate-900 truncate">{{ ag.clienteNome }}</p>
                            @if (ag.aguardandoBaixa) {
                              <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                                aguardando baixa
                              </span>
                            }
                          </div>
                          <p class="text-xs text-slate-500 truncate">
                            {{ ag.servicoNome }} ({{ ag.duracaoMinutos }} min)
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        (click)="concluirRapido(ag)"
                        class="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm cursor-pointer"
                      >
                        ✓ Concluir
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Contatos do Mês + Gráfico 6 Meses -->
          <section class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-5">
            <div>
              <div class="flex items-center justify-between mb-3">
                <div>
                  <h2 class="text-base font-bold text-slate-900">Contatos do mês</h2>
                  <p class="text-xs text-slate-500">Taxa de sucesso: <strong>{{ r.contatosDoMes.taxaSucesso }}%</strong></p>
                </div>
                <a routerLink="/contatos" class="text-xs font-semibold text-blue-600 hover:text-blue-700">
                  Abrir contatos →
                </a>
              </div>

              <div class="grid grid-cols-3 gap-2.5">
                <a [routerLink]="['/contatos']" [queryParams]="{ status: 'PENDENTE' }" class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-center hover:bg-amber-100/70 dark:hover:bg-amber-900/50 transition">
                  <p class="text-xl font-bold text-amber-700 dark:text-amber-300">{{ r.contatosDoMes.pendentes }}</p>
                  <p class="text-[11px] font-semibold text-amber-800 dark:text-amber-200 mt-0.5">Pendentes</p>
                </a>
                <a [routerLink]="['/contatos']" [queryParams]="{ status: 'CONCLUIDO' }" class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-center hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50 transition">
                  <p class="text-xl font-bold text-emerald-700 dark:text-emerald-300">{{ r.contatosDoMes.concluidos }}</p>
                  <p class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 mt-0.5">Concluídos</p>
                </a>
                <a [routerLink]="['/contatos']" [queryParams]="{ status: 'MAL_SUCEDIDO' }" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 text-center hover:bg-rose-100/70 dark:hover:bg-rose-900/50 transition">
                  <p class="text-xl font-bold text-rose-700 dark:text-rose-300">{{ r.contatosDoMes.malSucedidos }}</p>
                  <p class="text-[11px] font-semibold text-rose-800 dark:text-rose-200 mt-0.5">Mal-sucedidos</p>
                </a>
              </div>
            </div>

            <!-- Gráfico simples dos últimos 6 meses -->
            <div class="pt-4 border-t border-slate-100">
              <div class="flex items-center justify-between mb-3">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Contatos nos últimos 6 meses
                </h3>
                <div class="flex items-center gap-2.5 text-[11px] text-slate-500">
                  <span class="inline-flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></i>Concl.</span>
                  <span class="inline-flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-amber-400 inline-block"></i>Pend.</span>
                  <span class="inline-flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-rose-500 inline-block"></i>Mal-suc.</span>
                </div>
              </div>

              <div class="grid grid-cols-6 gap-2 items-end h-36 pt-4 px-1">
                @for (item of r.ultimosSeisMesesContatos; track item.mes) {
                  <div class="flex flex-col items-center h-full justify-end">
                    <span class="text-[10px] font-semibold text-slate-500 mb-1">{{ item.total }}</span>
                    <div class="w-full max-w-[30px] bg-slate-100 rounded-t-lg overflow-hidden flex flex-col justify-end" [style.height.%]="alturaBarraTotal(item)">
                      @if (item.malSucedidos > 0) {
                        <div class="bg-rose-500 w-full" [style.height.%]="proporcaoSegmento(item.malSucedidos, item.total)" [title]="'Mal-sucedidos: ' + item.malSucedidos"></div>
                      }
                      @if (item.pendentes > 0) {
                        <div class="bg-amber-400 w-full" [style.height.%]="proporcaoSegmento(item.pendentes, item.total)" [title]="'Pendentes: ' + item.pendentes"></div>
                      }
                      @if (item.concluidos > 0) {
                        <div class="bg-emerald-500 w-full" [style.height.%]="proporcaoSegmento(item.concluidos, item.total)" [title]="'Concluídos: ' + item.concluidos"></div>
                      }
                    </div>
                    <span class="text-[10px] font-medium text-slate-500 mt-1.5">{{ item.rotulo }}</span>
                  </div>
                }
              </div>
            </div>
          </section>
        </div>
        }
      }
    </div>
  `
})
export class DashboardComponent {
  readonly auth = inject(AuthService);
  readonly modalAgendamento = inject(AgendamentoModalService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly resumo = signal<DashboardResumo | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly primeiroNome = computed(() => {
    const nome = this.auth.usuario()?.nome ?? 'Profissional';
    return nome.split(' ')[0];
  });

  private readonly maxTotalGrafico = computed(() => {
    const serie = this.resumo()?.ultimosSeisMesesContatos ?? [];
    return Math.max(1, ...serie.map((s) => s.total));
  });

  constructor() {
    effect(() => {
      this.api.versaoDados();
      this.carregar();
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.api.obterDashboardResumo().subscribe({
      next: (dados) => {
        this.resumo.set(dados);
        this.carregando.set(false);
      },
      error: (err) => {
        this.carregando.set(false);
        this.erro.set(extrairMensagemErro(err));
      }
    });
  }

  concluirRapido(ag: Agendamento): void {
    this.api.concluirAgendamento(ag.id).subscribe({
      next: () => {
        this.api.notificarAtualizacao();
        this.toast.mostrar(`Atendimento de ${ag.clienteNome} concluído.`, 'sucesso', {
          acaoTexto: 'Desfazer',
          acao: () => {
            this.api.reabrirAgendamento(ag.id).subscribe({
              next: () => {
                this.toast.mostrar('Agendamento reaberto!', 'info');
                this.api.notificarAtualizacao();
              }
            });
          }
        });
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  alturaBarraTotal(item: ContatosMesGraficoItem): number {
    if (item.total === 0) return 6;
    return Math.max(14, Math.round((item.total / this.maxTotalGrafico()) * 100));
  }

  proporcaoSegmento(valor: number, total: number): number {
    if (total === 0) return 0;
    return (valor / total) * 100;
  }
}
