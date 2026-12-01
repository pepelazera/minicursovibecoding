import { Injectable, signal } from '@angular/core';
import { Agendamento } from '../models/api.models';

export type ModoModalAgendamento = 'CRIAR' | 'EDITAR' | 'REAGENDAR';

export interface ContextoModalAgendamento {
  modo: ModoModalAgendamento;
  agendamento?: Agendamento;
  dataInicial?: string;
  clienteIdPreSelecionado?: number | null;
  novoClienteNome?: string;
  novoClienteTelefone?: string;
  observacoesIniciais?: string;
}

@Injectable({ providedIn: 'root' })
export class AgendamentoModalService {
  readonly contexto = signal<ContextoModalAgendamento | null>(null);

  abrirNovo(opcoes?: Partial<Omit<ContextoModalAgendamento, 'modo'>>): void {
    this.contexto.set({
      modo: 'CRIAR',
      ...opcoes
    });
  }

  abrirEdicao(agendamento: Agendamento): void {
    this.contexto.set({
      modo: 'EDITAR',
      agendamento
    });
  }

  abrirReagendamento(agendamento: Agendamento): void {
    this.contexto.set({
      modo: 'REAGENDAR',
      agendamento
    });
  }

  fechar(): void {
    this.contexto.set(null);
  }
}
