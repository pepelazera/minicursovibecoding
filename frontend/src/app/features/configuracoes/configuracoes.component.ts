import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RotuloCliente, Servico } from '../../core/models/api.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extrairMensagemErro, formatarMoeda } from '../../shared/utils/format.utils';

@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-7 max-w-4xl">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900">Configurações e Serviços</h1>
        <p class="text-xs sm:text-sm text-slate-500">
          Personalize seu negócio, fuso horário e catálogo de serviços
        </p>
      </div>

      @if (erro()) {
        <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <span class="text-sm">{{ erro() }}</span>
          <button
            type="button"
            (click)="carregarTudo()"
            class="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Recarregar
          </button>
        </div>
      }

      <!-- Seção 1: Dados do Negócio e Rótulo -->
      <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div>
          <h2 class="text-base font-bold text-slate-900">Preferências do negócio</h2>
          <p class="text-xs text-slate-500">
            O rótulo escolhido será exibido em todas as telas do sistema.
          </p>
        </div>

        <form (ngSubmit)="salvarConfiguracoes()" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Seu nome *</label>
              <input
                type="text"
                required
                [(ngModel)]="nome"
                name="nome"
                class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Nome do negócio *</label>
              <input
                type="text"
                required
                [(ngModel)]="nomeNegocio"
                name="nomeNegocio"
                class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Fuso horário *</label>
              <select
                [(ngModel)]="fusoHorario"
                name="fusoHorario"
                class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-blue-500 outline-none"
              >
                @for (fuso of fusosDisponiveis; track fuso.valor) {
                  <option [value]="fuso.valor">{{ fuso.rotulo }}</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Como chamar quem é atendido *
              </label>
              <div class="grid grid-cols-3 gap-1.5 sm:gap-2">
                @for (op of opcoesRotulo; track op.valor) {
                  <button
                    type="button"
                    (click)="rotuloCliente = op.valor"
                    [class]="rotuloCliente === op.valor
                      ? 'py-2.5 px-2 sm:px-3 rounded-xl border-2 border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-200 font-bold text-xs text-center whitespace-nowrap cursor-pointer'
                      : 'py-2.5 px-2 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-xs text-center whitespace-nowrap cursor-pointer'"
                  >
                    {{ op.texto }}
                  </button>
                }
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span class="text-xs text-slate-400">Conta: {{ email }}</span>
            <button
              type="submit"
              [disabled]="salvandoConfig()"
              class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              {{ salvandoConfig() ? 'Salvando...' : 'Salvar configurações' }}
            </button>
          </div>
        </form>
      </section>

      <!-- Seção 2: Cadastro de Serviços -->
      <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-slate-900">Serviços oferecidos</h2>
            <p class="text-xs text-slate-500">Defina a duração padrão e o preço (opcional)</p>
          </div>
          <button
            type="button"
            (click)="abrirNovoServico()"
            class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            + Novo serviço
          </button>
        </div>

        @if (carregandoServicos()) {
          <div class="h-24 rounded-xl bg-slate-100 animate-pulse"></div>
        } @else if (servicos().length === 0) {
          <div class="py-8 text-center border border-dashed border-slate-200 rounded-xl">
            <p class="text-sm font-medium text-slate-600">Nenhum serviço cadastrado ainda.</p>
          </div>
        } @else {
          <div class="divide-y divide-slate-100">
            @for (s of servicos(); track s.id) {
              <div class="py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <p class="text-sm font-bold text-slate-900" [class.line-through]="!s.ativo">{{ s.nome }}</p>
                    @if (!s.ativo) {
                      <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">
                        Inativo
                      </span>
                    }
                  </div>
                  <p class="text-xs text-slate-500">
                    Duração padrão: {{ s.duracaoMinutos }} min
                    @if (s.preco !== null) { • Preço: {{ formatarMoeda(s.preco) }} }
                  </p>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    (click)="abrirEdicaoServico(s)"
                    class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    Editar
                  </button>
                  @if (s.ativo) {
                    <button
                      type="button"
                      (click)="removerServico(s)"
                      class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 dark:border dark:border-rose-800/60 text-xs font-medium cursor-pointer"
                    >
                      Remover
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="reativarServico(s)"
                      class="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300 dark:border dark:border-emerald-800/60 text-xs font-medium cursor-pointer"
                    >
                      Reativar
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      </section>

      <!--Sair no Mobile-->
      <div class="md:hidden pt-2">
        <button
          type="button"
          (click)="auth.logout()"
          class="w-full py-3 rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-sm font-semibold cursor-pointer"
        >
          Sair da conta
        </button>
      </div>

      <!-- Modal Serviço -->
      @if (modalServicoAberto()) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4">
          <div class="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-bold text-slate-900">
                {{ servicoEditandoId() ? 'Editar serviço' : 'Novo serviço' }}
              </h3>
              <button type="button" (click)="modalServicoAberto.set(false)" aria-label="Fechar modal de serviço" class="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
            </div>

            <form (ngSubmit)="salvarServico()" class="space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nome do serviço *</label>
                <input
                  type="text"
                  required
                  [(ngModel)]="servicoNome"
                  name="servicoNome"
                  placeholder="Ex: Consulta de Retorno / Corte Social"
                  class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Duração padrão (min) *</label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    required
                    [(ngModel)]="servicoDuracao"
                    name="servicoDuracao"
                    class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Preço em R$ (opcional)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    [(ngModel)]="servicoPreco"
                    name="servicoPreco"
                    placeholder="Ex: 60.00"
                    class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  (click)="modalServicoAberto.set(false)"
                  class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                >
                  Salvar serviço
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class ConfiguracoesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly formatarMoeda = formatarMoeda;

  nome = '';
  email = '';
  nomeNegocio = '';
  fusoHorario = 'America/Sao_Paulo';
  rotuloCliente: RotuloCliente = 'CLIENTE';

  readonly fusosDisponiveis = [
    { valor: 'America/Sao_Paulo', rotulo: 'Brasília / São Paulo (GMT-3)' },
    { valor: 'America/Manaus', rotulo: 'Manaus / Amazônia (GMT-4)' },
    { valor: 'America/Cuiaba', rotulo: 'Cuiabá / Mato Grosso (GMT-4)' },
    { valor: 'America/Fortaleza', rotulo: 'Fortaleza / Nordeste (GMT-3)' },
    { valor: 'America/Rio_Branco', rotulo: 'Rio Branco / Acre (GMT-5)' },
    { valor: 'America/Noronha', rotulo: 'Fernando de Noronha (GMT-2)' },
    { valor: 'Europe/Lisbon', rotulo: 'Lisboa / Portugal' }
  ];

  readonly opcoesRotulo: { valor: RotuloCliente; texto: string }[] = [
    { valor: 'CLIENTE', texto: 'Cliente' },
    { valor: 'PACIENTE', texto: 'Paciente' },
    { valor: 'ALUNO', texto: 'Aluno' }
  ];

  readonly servicos = signal<Servico[]>([]);
  readonly carregandoServicos = signal(false);
  readonly salvandoConfig = signal(false);
  readonly erro = signal<string | null>(null);

  readonly modalServicoAberto = signal(false);
  readonly servicoEditandoId = signal<number | null>(null);
  servicoNome = '';
  servicoDuracao = 45;
  servicoPreco: number | null = null;
  servicoAtivo = true;

  ngOnInit(): void {
    this.carregarTudo();
  }

  carregarTudo(): void {
    this.erro.set(null);
    this.api.obterConfiguracoes().subscribe({
      next: (u) => {
        this.nome = u.nome;
        this.email = u.email;
        this.nomeNegocio = u.nomeNegocio;
        this.fusoHorario = u.fusoHorario;
        this.rotuloCliente = u.rotuloCliente;
        this.auth.atualizarUsuarioLocal(u);
      },
      error: (err) => this.erro.set(extrairMensagemErro(err))
    });

    this.carregarServicos();
  }

  carregarServicos(): void {
    this.carregandoServicos.set(true);
    this.api.listarServicos(false).subscribe({
      next: (lista) => {
        this.servicos.set(lista);
        this.carregandoServicos.set(false);
      },
      error: (err) => {
        this.carregandoServicos.set(false);
        this.erro.set(extrairMensagemErro(err));
      }
    });
  }

  salvarConfiguracoes(): void {
    if (!this.nome.trim() || !this.nomeNegocio.trim()) {
      this.toast.mostrar('Informe seu nome e o nome do negócio.', 'erro');
      return;
    }
    this.salvandoConfig.set(true);
    this.api
      .atualizarConfiguracoes({
        nome: this.nome.trim(),
        nomeNegocio: this.nomeNegocio.trim(),
        fusoHorario: this.fusoHorario,
        rotuloCliente: this.rotuloCliente
      })
      .subscribe({
        next: (atualizado) => {
          this.salvandoConfig.set(false);
          this.auth.atualizarUsuarioLocal(atualizado);
          this.toast.mostrar('Configurações atualizadas com sucesso!');
        },
        error: (err) => {
          this.salvandoConfig.set(false);
          this.toast.mostrar(extrairMensagemErro(err), 'erro');
        }
      });
  }

  abrirNovoServico(): void {
    this.servicoEditandoId.set(null);
    this.servicoNome = '';
    this.servicoDuracao = 45;
    this.servicoPreco = null;
    this.servicoAtivo = true;
    this.modalServicoAberto.set(true);
  }

  abrirEdicaoServico(s: Servico): void {
    this.servicoEditandoId.set(s.id);
    this.servicoNome = s.nome;
    this.servicoDuracao = s.duracaoMinutos;
    this.servicoPreco = s.preco;
    this.servicoAtivo = s.ativo;
    this.modalServicoAberto.set(true);
  }

  salvarServico(): void {
    if (!this.servicoNome.trim() || !this.servicoDuracao || this.servicoDuracao < 5) {
      this.toast.mostrar('Informe o nome e uma duração mínima de 5 minutos.', 'erro');
      return;
    }

    const payload = {
      nome: this.servicoNome.trim(),
      duracaoMinutos: Number(this.servicoDuracao),
      preco: this.servicoPreco !== null && String(this.servicoPreco) !== '' ? Number(this.servicoPreco) : null,
      ativo: this.servicoAtivo
    };

    const id = this.servicoEditandoId();
    const req$ = id ? this.api.atualizarServico(id, payload) : this.api.criarServico(payload);

    req$.subscribe({
      next: () => {
        this.modalServicoAberto.set(false);
        this.toast.mostrar(id ? 'Serviço atualizado!' : 'Serviço cadastrado!');
        this.carregarServicos();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  removerServico(s: Servico): void {
    this.api.excluirServico(s.id).subscribe({
      next: () => {
        this.toast.mostrar('Serviço removido/inativado.');
        this.carregarServicos();
      },
      error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
    });
  }

  reativarServico(s: Servico): void {
    this.api
      .atualizarServico(s.id, {
        nome: s.nome,
        duracaoMinutos: s.duracaoMinutos,
        preco: s.preco,
        ativo: true
      })
      .subscribe({
        next: () => {
          this.toast.mostrar('Serviço reativado!');
          this.carregarServicos();
        },
        error: (err) => this.toast.mostrar(extrairMensagemErro(err), 'erro')
      });
  }
}
