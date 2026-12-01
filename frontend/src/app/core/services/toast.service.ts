import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  mensagem: string;
  tipo: 'sucesso' | 'erro' | 'aviso' | 'info';
  acaoTexto?: string;
  acao?: () => void;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private proximoId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  mostrar(
    mensagem: string,
    tipo: ToastItem['tipo'] = 'sucesso',
    opcoes?: { acaoTexto?: string; acao?: () => void; duracaoMs?: number }
  ): void {
    const id = this.proximoId++;
    const item: ToastItem = {
      id,
      mensagem,
      tipo,
      acaoTexto: opcoes?.acaoTexto,
      acao: opcoes?.acao
    };
    this.toasts.update((lista) => [...lista, item]);

    const duracao = opcoes?.duracaoMs ?? (opcoes?.acao ? 6500 : 4000);
    setTimeout(() => this.remover(id), duracao);
  }

  executarAcao(item: ToastItem): void {
    if (item.acao) {
      item.acao();
    }
    this.remover(item.id);
  }

  remover(id: number): void {
    this.toasts.update((lista) => lista.filter((t) => t.id !== id));
  }
}
