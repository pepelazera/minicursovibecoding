import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  Agendamento,
  DiaSemanaAgenda,
  GrupoFilaSemana,
  Pagina,
  SemanaAgenda
} from '../../core/models/api.models';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  extrairMensagemErro,
  formatarDataBrCompleta,
  formatarMoeda
} from '../../shared/utils/format.utils';

type AbaAgenda = 'semana' | 'fila' | 'concluidos' | 'desmarcados';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-5">
      <!-- Cabeçalho -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900">Agenda</h1>
          @if (semana(); as s) {
            <p class="text-xs sm:text-sm text-slate-500">
              Semana atual: {{ s.rotuloSemana }} • Fuso {{ s.fusoHorario }}
            </p>
          }
        </div>

        <div class="flex items-center gap-2">
          @if (semBaixa().length > 0) {
            <button
              type="button"
              (click)="mostrarPainelSemBaixa.set(!mostrarPainelSemBaixa())"
              class="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition cursor-pointer"
            >
              ⚠️ {{ semBaixa().length }} sem baixa
            </button>
          }
          <button
            type="button"
            (click)="modalAgendamento.abrirNovo()"
            class="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            + Novo agendamento
          </button>
        </div>
      </div>

      <!-- Painel de Agendamentos Sem Baixa (semanas anteriores) -->
      @if (mostrarPainelSemBaixa() && semBaixa().length > 0) {
        <div class="rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-sm font-bold text-amber-950">
                Agendamentos de semanas anteriores aguardando baixa ({{ semBaixa().length }})
              </h2>
              <p class="text-xs text-amber-800">
                Confirme se esses atendimentos foram concluídos ou desmarcados.
              </p>
            </div>
            <button
              type="button"
              (click)="mostrarPainelSemBaixa.set(false)"
              class="text-xs font-semibold text-amber-900 hover:underline cursor-pointer"
            >
              Ocultar
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            @for (ag of semBaixa(); track ag.id) {
              <div class="bg-white rounded-xl p-3.5 border border-amber-200 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-bold text-slate-900 truncate">{{ ag.clienteNome }}</p>
                  <p class="text-xs text-slate-600">
                    {{ formatarDataBrCompleta(ag.data) }} às {{ ag.horarioInicio }} • {{ ag.servicoNome }}
                  </p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    (click)="concluir(ag)"
                    class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Concluir
                  </button>
                  <button
                    type="button"
                    (click)="abrirModalDesmarcar(ag)"
                    class="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Desmarcar
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- 4 Abas -->
      <div class="relative">
        <div
          (scroll)="aoRolarAbas($event)"
          class="flex overflow-x-auto gap-1 sm:gap-1.5 bg-slate-200/70 dark:bg-slate-800/80 p-1 pr-7 sm:pr-1 rounded-2xl"
        >
          <button
            type="button"
            (click)="selecionarAba('semana')"
            [class]="classeAba('semana')"
          >
            Esta semana
            @if (totalNaSemana() > 0) {
              <span class="ml-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[11px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-200">{{ totalNaSemana() }}</span>
            }
          </button>

          <button
            type="button"
            (click)="selecionarAba('fila')"
            [class]="classeAba('fila')"
          >
            Fila de espera
            @if (totalNaFila() > 0) {
              <span class="ml-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[11px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200">{{ totalNaFila() }}</span>
            }
          </button>

          <button
            type="button"
            (click)="selecionarAba('concluidos')"
            [class]="classeAba('concluidos')"
          >
            Concluídos
          </button>

          <button
            type="button"
            (click)="selecionarAba('desmarcados')"
            [class]="classeAba('desmarcados')"
          >
            Desmarcados
          </button>
        </div>

        @if (!abasRoladasAteFim()) {
          <div
            aria-hidden="true"
            class="pointer-events-none sm:hidden absolute inset-y-1 right-1 w-9 rounded-r-xl bg-gradient-to-l from-slate-200 dark:from-slate-800 via-slate-200/85 dark:via-slate-800/85 to-transparent flex items-center justify-end pr-1.5 text-slate-500 dark:text-slate-300 text-xs font-bold"
          >
            ›
          </div>
        }
      </div>

      <!-- Estado de Erro -->
      @if (erro()) {
        <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <span class="text-sm">{{ erro() }}</span>
          <button
            type="button"
            (click)="recarregarAbaAtual()"
            class="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      }

      <!-- ABA 1: ESTA SEMANA -->
      @if (abaAtiva() === 'semana') {
        @if (carregando()) {
          <div class="grid grid-cols-1 lg:grid-cols-7 gap-3">
            @for (i of [1, 2, 3, 4, 5, 6, 7]; track i) {
              <div class="h-44 rounded-2xl bg-white border border-slate-200 p-4 animate-pulse"></div>
            }
          </div>
        } @else {
          @if (semana(); as s) {
          @if (totalNaSemana() === 0) {
            <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <p class="text-base font-semibold text-slate-700">Nenhum agendamento nesta semana</p>
              <p class="text-xs text-slate-500 mt-1">Aproveite para cadastrar novos atendimentos na agenda.</p>
              <button
                type="button"
                (click)="modalAgendamento.abrirNovo()"
                class="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                + Novo agendamento
              </button>
            </div>
          }

          <!-- Visão Desktop: 7 colunas (Seg a Dom) -->
          <div class="hidden lg:grid lg:grid-cols-7 gap-3 items-start">
            @for (dia of s.dias; track dia.data) {
              <div
                class="rounded-2xl border flex flex-col min-h-[260px]"
                [class]="dia.hoje ? 'bg-blue-50/40 border-blue-400 ring-1 ring-blue-300' : 'bg-white border-slate-200'"
              >
                <div
                  class="px-3 py-2.5 border-b flex items-center justify-between rounded-t-2xl"
                  [class]="dia.hoje ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-100 text-slate-700'"
                >
                  <div>
                    <p class="text-xs font-bold uppercase tracking-wide">{{ dia.diaCurto }}</p>
                    <p class="text-[11px] opacity-85">{{ dia.dataFormatada }}</p>
                  </div>
                  <div class="flex items-center gap-1">
                    @if (dia.hoje) {
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20">HOJE</span>
                    }
                    <button
                      type="button"
                      (click)="modalAgendamento.abrirNovo({ dataInicial: dia.data })"
                      [class]="dia.hoje ? 'w-6 h-6 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold cursor-pointer' : 'w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer'"
                      [attr.aria-label]="'Agendar em ' + dia.dataFormatada"
                      title="Agendar neste dia"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div class="p-2 space-y-2 flex-1">
                  @if (dia.agendamentos.length === 0) {
                    <p class="text-[11px] text-slate-400 text-center py-6">Livre</p>
                  } @else {
                    @for (ag of dia.agendamentos; track ag.id) {
                      <div class="bg-white rounded-xl border border-slate-200 p-2.5 shadow-2xs space-y-2 hover:border-blue-300 transition">
                        <div class="flex items-center justify-between gap-1">
                          <span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs">
                            {{ ag.horarioInicio }}
                          </span>
                          @if (ag.aguardandoBaixa) {
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                              aguardando baixa
                            </span>
                          }
                        </div>

                        <div>
                          <p class="text-xs font-bold text-slate-900 leading-snug">{{ ag.clienteNome }}</p>
                          <p class="text-[11px] text-slate-500 leading-snug">{{ ag.servicoNome }}</p>
                          @if (ag.observacoes) {
                            <p class="text-[10px] text-slate-400 truncate mt-0.5" [title]="ag.observacoes">
                              {{ ag.observacoes }}
                            </p>
                          }
                        </div>

                        <div class="pt-1.5 border-t border-slate-100 flex flex-wrap gap-1">
                          <button
                            type="button"
                            (click)="concluir(ag)"
                            class="flex-1 py-1 px-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Concluir
                          </button>
                          <button
                            type="button"
                            (click)="abrirModalDesmarcar(ag)"
                            class="py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium cursor-pointer"
                            aria-label="Desmarcar agendamento"
                            title="Desmarcar"
                          >
                            ✕
                          </button>
                          <button
                            type="button"
                            (click)="modalAgendamento.abrirReagendamento(ag)"
                            class="py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium cursor-pointer"
                            aria-label="Reagendar agendamento"
                            title="Reagendar"
                          >
                            📅
                          </button>
                          <button
                            type="button"
                            (click)="modalAgendamento.abrirEdicao(ag)"
                            class="py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium cursor-pointer"
                            aria-label="Editar agendamento"
                            title="Editar"
                          >
                            ✎
                          </button>
                        </div>
                      </div>
                    }
                  }
                </div>
              </div>
            }
          </div>

          <!-- Visão Celular / Tablet: Lista agrupada por dia (Hoje aberto e destacado) -->
          <div class="lg:hidden space-y-2.5">
            @for (dia of s.dias; track dia.data) {
              <div
                class="rounded-2xl border overflow-hidden transition"
                [class]="dia.hoje ? 'bg-blue-50/30 border-blue-400 ring-1 ring-blue-200' : 'bg-white border-slate-200'"
              >
                <button
                  type="button"
                  (click)="alternarDiaMobile(dia.data)"
                  class="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                  [class]="dia.hoje ? 'bg-blue-600 text-white' : 'bg-white text-slate-800'"
                >
                  <div class="flex items-center gap-2.5">
                    <span class="font-bold text-sm">{{ dia.diaSemana }}</span>
                    <span [class]="dia.hoje ? 'text-xs text-blue-100' : 'text-xs text-slate-500'">
                      {{ dia.dataFormatada }}
                    </span>
                    @if (dia.hoje) {
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-blue-700">
                        HOJE
                      </span>
                    }
                  </div>
                  <div class="flex items-center gap-2">
                    <span
                      class="px-2 py-0.5 rounded-full text-xs font-semibold"
                      [class]="dia.hoje ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-600'"
                    >
                      {{ dia.agendamentos.length }}
                    </span>
                    <span class="text-xs">{{ diaAbertoMobile(dia) ? '▾' : '▸' }}</span>
                  </div>
                </button>

                @if (diaAbertoMobile(dia)) {
                  <div class="p-3 space-y-2.5 border-t border-slate-100">
                    @if (dia.agendamentos.length === 0) {
                      <div class="py-3 flex items-center justify-between text-xs text-slate-500">
                        <span>Sem agendamentos neste dia.</span>
                        <button
                          type="button"
                          (click)="modalAgendamento.abrirNovo({ dataInicial: dia.data })"
                          class="font-semibold text-blue-600 cursor-pointer"
                        >
                          + Agendar
                        </button>
                      </div>
                    } @else {
                      @for (ag of dia.agendamentos; track ag.id) {
                        <div class="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5 shadow-2xs">
                          <div class="flex items-start justify-between gap-2">
                            <div>
                              <div class="flex items-center gap-2 flex-wrap">
                                <span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs">
                                  {{ ag.horarioInicio }} - {{ ag.horarioFim }}
                                </span>
                                @if (ag.aguardandoBaixa) {
                                  <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                                    aguardando baixa
                                  </span>
                                }
                              </div>
                              <p class="text-sm font-bold text-slate-900 mt-1.5">{{ ag.clienteNome }}</p>
                              <p class="text-xs text-slate-500">{{ ag.servicoNome }} • {{ ag.clienteTelefone }}</p>
                              @if (ag.observacoes) {
                                <p class="text-xs text-slate-500 italic mt-1">"{{ ag.observacoes }}"</p>
                              }
                            </div>
                          </div>

                          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              (click)="concluir(ag)"
                              class="py-2 px-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              ✓ Concluir
                            </button>
                            <button
                              type="button"
                              (click)="abrirModalDesmarcar(ag)"
                              class="py-2 px-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Desmarcar
                            </button>
                            <button
                              type="button"
                              (click)="modalAgendamento.abrirReagendamento(ag)"
                              class="py-2 px-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Reagendar
                            </button>
                            <button
                              type="button"
                              (click)="modalAgendamento.abrirEdicao(ag)"
                              class="py-2 px-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Editar
                            </button>
                          </div>
                        </div>
                      }
                    }
                  </div>
                }
              </div>
            }
          </div>
          }
        }
      }

      <!-- ABA 2: FILA DE ESPERA -->
      @if (abaAtiva() === 'fila') {
        @if (carregando()) {
          <div class="space-y-3">
            @for (i of [1, 2]; track i) {
              <div class="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
            }
          </div>
        } @else if (fila().length === 0) {
          <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p class="text-base font-semibold text-slate-700">Nenhum agendamento na fila de espera</p>
            <p class="text-xs text-slate-500 mt-1">
              Agendamentos marcados a partir da próxima segunda-feira aparecem automaticamente aqui.
            </p>
            <button
              type="button"
              (click)="modalAgendamento.abrirNovo()"
              class="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              + Agendar para próximas semanas
            </button>
          </div>
        } @else {
          <div class="space-y-5">
            @for (grupo of fila(); track grupo.inicioSemana) {
              <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h2 class="text-sm font-bold text-slate-800">{{ grupo.rotulo }}</h2>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    {{ grupo.agendamentos.length }} {{ grupo.agendamentos.length === 1 ? 'agendamento' : 'agendamentos' }}
                  </span>
                </div>

                <div class="divide-y divide-slate-100">
                  @for (ag of grupo.agendamentos; track ag.id) {
                    <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div class="flex items-start gap-3.5">
                        <div class="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-center shrink-0">
                          <p class="text-xs font-bold">{{ ag.dataFormatada }}</p>
                          <p class="text-xs font-semibold">{{ ag.horarioInicio }}</p>
                        </div>
                        <div>
                          <p class="text-sm font-bold text-slate-900">{{ ag.clienteNome }}</p>
                          <p class="text-xs text-slate-500">
                            {{ ag.servicoNome }} ({{ ag.duracaoMinutos }} min) • {{ ag.clienteTelefone }}
                          </p>
                          @if (ag.observacoes) {
                            <p class="text-xs text-slate-500 mt-1">{{ ag.observacoes }}</p>
                          }
                        </div>
                      </div>

                      <div class="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          (click)="concluir(ag)"
                          class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Concluir
                        </button>
                        <button
                          type="button"
                          (click)="abrirModalDesmarcar(ag)"
                          class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Desmarcar
                        </button>
                        <button
                          type="button"
                          (click)="modalAgendamento.abrirReagendamento(ag)"
                          class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Reagendar
                        </button>
                        <button
                          type="button"
                          (click)="modalAgendamento.abrirEdicao(ag)"
                          class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </section>
            }
          </div>
        }
      }

      <!-- ABAS 3 e 4: CONCLUÍDOS & DESMARCADOS -->
      @if (abaAtiva() === 'concluidos' || abaAtiva() === 'desmarcados') {
        <!-- Barra de Filtros -->
        <form (ngSubmit)="filtrarHistorico()" class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">
              Buscar por nome do {{ auth.rotuloSingularMin() }}
            </label>
            <input
              type="text"
              [(ngModel)]="filtroBusca"
              name="filtroBusca"
              [placeholder]="'Digite o nome do ' + auth.rotuloSingularMin() + '...'"
              class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">De</label>
            <input
              type="date"
              [(ngModel)]="filtroDe"
              name="filtroDe"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
            />
          </div>
          <div class="flex gap-2">
            <div class="flex-1">
              <label class="block text-xs font-semibold text-slate-600 mb-1">Até</label>
              <input
                type="date"
                [(ngModel)]="filtroAte"
                name="filtroAte"
                class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              class="self-end px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Filtrar
            </button>
          </div>
        </form>

        @if (carregando()) {
          <div class="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
        } @else {
          @if (historico(); as pag) {
          @if (pag.conteudo.length === 0) {
            <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <p class="text-base font-semibold text-slate-700">
                Nenhum agendamento {{ abaAtiva() === 'concluidos' ? 'concluído' : 'desmarcado' }} encontrado
              </p>
              <p class="text-xs text-slate-500 mt-1">Ajuste os filtros de período ou busca acima.</p>
            </div>
          } @else {
            <div class="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
              @for (ag of pag.conteudo; track ag.id) {
                <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        class="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        [class]="ag.status === 'CONCLUIDO' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
                      >
                        {{ ag.status === 'CONCLUIDO' ? 'Concluído' : 'Desmarcado' }}
                      </span>
                      <span class="text-xs font-semibold text-slate-500">
                        {{ formatarDataBrCompleta(ag.data) }} às {{ ag.horarioInicio }}
                      </span>
                    </div>
                    <p class="text-sm font-bold text-slate-900">{{ ag.clienteNome }}</p>
                    <p class="text-xs text-slate-500">
                      {{ ag.servicoNome }}
                      @if (ag.servicoPreco !== null) { • {{ formatarMoeda(ag.servicoPreco) }} }
                    </p>
                    @if (ag.status === 'DESMARCADO' && ag.motivoCancelamento) {
                      <p class="text-xs text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 inline-block mt-1">
                        Motivo: {{ ag.motivoCancelamento }}
                      </p>
                    }
                  </div>

                  <button
                    type="button"
                    (click)="reabrirManual(ag)"
                    class="self-end sm:self-center px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Reabrir agendamento
                  </button>
                </div>
              }
            </div>

            <!-- Paginação -->
            @if (pag.totalPaginas > 1) {
              <div class="flex items-center justify-between pt-2 text-xs text-slate-600">
                <span>
                  Página {{ pag.pagina + 1 }} de {{ pag.totalPaginas }} ({{ pag.totalElementos }} registros)
                </span>
                <div class="flex gap-2">
                  <button
                    type="button"
                    [disabled]="pag.pagina === 0"
                    (click)="irParaPagina(pag.pagina - 1)"
                    class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    [disabled]="pag.ultima"
                    (click)="irParaPagina(pag.pagina + 1)"
                    class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    Próxima →
                  </button>
                </div>
              </div>
            }
          }
          }
        }
      }

      <!-- Mini-modal de Desmarcação (motivo opcional) -->
      @if (agendamentoParaDesmarcar(); as alvo) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div class="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 class="text-base font-bold text-slate-900">Desmarcar agendamento</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                {{ alvo.clienteNome }} • {{ alvo.dataFormatada }} às {{ alvo.horarioInicio }}
              </p>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Motivo do cancelamento (opcional)
              </label>
              <input
                type="text"
                [(ngModel)]="motivoDesmarcar"
                placeholder="Ex: Pediu para remarcar na próxima semana"
                class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
              />
            </div>

            <div class="flex justify-end gap-2">
              <button
                type="button"
                (click)="agendamentoParaDesmarcar.set(null)"
                class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                (click)="confirmarDesmarcar()"
                class="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 cursor-pointer"
              >
                Confirmar desmarcação
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AgendaComponent {
  readonly auth = inject(AuthService);
  readonly modalAgendamento = inject(AgendamentoModalService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly formatarDataBrCompleta = formatarDataBrCompleta;
  readonly formatarMoeda = formatarMoeda;

  readonly abaAtiva = signal<AbaAgenda>('semana');
  readonly semana = signal<SemanaAgenda | null>(null);
  readonly fila = signal<GrupoFilaSemana[]>([]);
  readonly semBaixa = signal<Agendamento[]>([]);
  readonly historico = signal<Pagina<Agendamento> | null>(null);
  readonly mostrarPainelSemBaixa = signal(false);

  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly diasAbertosMobile = signal<Record<string, boolean>>({});
  readonly abasRoladasAteFim = signal(false);

  readonly agendamentoParaDesmarcar = signal<Agendamento | null>(null);
  motivoDesmarcar = '';

  filtroBusca = '';
  filtroDe = '';
  filtroAte = '';
  paginaHistorico = 0;

  readonly totalNaSemana = computed(() => {
    const s = this.semana();
    if (!s) return 0;
    return s.dias.reduce((acc, d) => acc + d.agendamentos.length, 0);
  });

  readonly totalNaFila = computed(() =>
    this.fila().reduce((acc, g) => acc + g.agendamentos.length, 0)
  );

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const aba = params.get('aba');
      if (aba === 'fila' || aba === 'concluidos' || aba === 'desmarcados' || aba === 'semana') {
        this.abaAtiva.set(aba);
      }
      if (params.get('semBaixa') === '1') {
        this.mostrarPainelSemBaixa.set(true);
      }
    });

    effect(() => {
      this.api.versaoDados();
      this.abaAtiva();
      this.recarregarAbaAtual();
    });
  }

  selecionarAba(aba: AbaAgenda): void {
    this.paginaHistorico = 0;
    this.abaAtiva.set(aba);
  }

  aoRolarAbas(event: Event): void {
    const el = event.target as HTMLElement;
    const noFim = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (this.abasRoladasAteFim() !== noFim) {
      this.abasRoladasAteFim.set(noFim);
    }
  }

  classeAba(aba: AbaAgenda): string {
    const base = 'flex-1 min-w-fit py-2 px-2.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer ';
    return this.abaAtiva() === aba
      ? base + 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
      : base + 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
  }

  recarregarAbaAtual(): void {
    this.erro.set(null);
    this.api.obterSemBaixa().subscribe({
      next: (lista) => this.semBaixa.set(lista)
    });

    const aba = this.abaAtiva();
    this.carregando.set(true);

    if (aba === 'semana') {
      this.api.obterSemana().subscribe({
        next: (dados) => {
          this.semana.set(dados);
          const mapaInicial: Record<string, boolean> = {};
          for (const d of dados.dias) {
            mapaInicial[d.data] = d.hoje || d.agendamentos.length > 0 && dados.dias.every((x) => !x.hoje);
          }
          const diaHoje = dados.dias.find((d) => d.hoje);
          if (diaHoje) {
            mapaInicial[diaHoje.data] = true;
          }
          this.diasAbertosMobile.update((atual) => ({ ...mapaInicial, ...atual }));
          this.carregando.set(false);
        },
        error: (err) => {
          this.carregando.set(false);
          this.erro.set(extrairMensagemErro(err));
        }
      });
      this.api.obterFila().subscribe({ next: (f) => this.fila.set(f) });
    } else if (aba === 'fila') {
      this.api.obterFila().subscribe({
        next: (f) => {
          this.fila.set(f);
          this.carregando.set(false);
        },
        error: (err) => {
          this.carregando.set(false);
          this.erro.set(extrairMensagemErro(err));
        }
      });
    } else {
      const status = aba === 'concluidos' ? 'CONCLUIDO' : 'DESMARCADO';
      this.api
        .buscarHistorico({
          status,
          de: this.filtroDe || undefined,
          ate: this.filtroAte || undefined,
          busca: this.filtroBusca.trim() || undefined,
          page: this.paginaHistorico,
          size: 10
        })
        .subscribe({
          next: (pag) => {
            this.historico.set(pag);
            this.carregando.set(false);
          },
          error: (err) => {
            this.carregando.set(false);
            this.erro.set(extrairMensagemErro(err));
          }
        });
    }
  }

  diaAbertoMobile(dia: DiaSemanaAgenda): boolean {
    const mapa = this.diasAbertosMobile();
    return mapa[dia.data] ?? dia.hoje;
  }

  alternarDiaMobile(data: string): void {
    this.diasAbertosMobile.update((m) => ({ ...m, [data]: !m[data] }));
  }

  filtrarHistorico(): void {
    this.paginaHistorico = 0;
    this.recarregarAbaAtual();
  }

  irParaPagina(novaPagina: number): void {
    this.paginaHistorico = novaPagina;
    this.recarregarAbaAtual();
  }

  concluir(ag: Agendamento): void {
    this.api.concluirAgendamento(ag.id).subscribe({
      next: () => {
        this.api.notificarAtualizacao();
        this.toast.mostrar(`Agendamento de ${ag.clienteNome} concluído!`, 'sucesso', {
          acaoTexto: 'Desfazer',
          acao: () => this.desfazerStatus(ag.id)
        });
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  abrirModalDesmarcar(ag: Agendamento): void {
    this.motivoDesmarcar = '';
    this.agendamentoParaDesmarcar.set(ag);
  }

  confirmarDesmarcar(): void {
    const alvo = this.agendamentoParaDesmarcar();
    if (!alvo) return;
    const motivo = this.motivoDesmarcar.trim();
    this.agendamentoParaDesmarcar.set(null);

    this.api.desmarcarAgendamento(alvo.id, motivo).subscribe({
      next: () => {
        this.api.notificarAtualizacao();
        this.toast.mostrar(`Agendamento de ${alvo.clienteNome} desmarcado.`, 'info', {
          acaoTexto: 'Desfazer',
          acao: () => this.desfazerStatus(alvo.id)
        });
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  reabrirManual(ag: Agendamento): void {
    this.desfazerStatus(ag.id);
  }

  private desfazerStatus(id: number): void {
    this.api.reabrirAgendamento(id).subscribe({
      next: () => {
        this.toast.mostrar('Ação desfeita! O agendamento voltou para ativo.', 'sucesso');
        this.api.notificarAtualizacao();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }
}
