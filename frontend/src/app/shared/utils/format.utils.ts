import { HttpErrorResponse } from '@angular/common/http';
import { CanalContato } from '../../core/models/api.models';

export function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}

export function formatarDataBrCompleta(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const partes = isoDate.substring(0, 10).split('-');
  if (partes.length !== 3) return isoDate;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function hojeIsoNoFuso(fusoHorario = 'America/Sao_Paulo'): string {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: fusoHorario }).format(new Date());
  } catch {
    return new Date().toISOString().substring(0, 10);
  }
}

export function mesAtualNoFuso(fusoHorario = 'America/Sao_Paulo'): string {
  return hojeIsoNoFuso(fusoHorario).substring(0, 7);
}

export function rotuloMesAno(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number);
  const nomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return `${nomes[(mes || 1) - 1]} de ${ano}`;
}

export function deslocarMes(anoMes: string, delta: number): string {
  const [ano, mes] = anoMes.split('-').map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  const novoAno = d.getFullYear();
  const novoMes = String(d.getMonth() + 1).padStart(2, '0');
  return `${novoAno}-${novoMes}`;
}

export function rotuloCanal(canal: CanalContato): string {
  const mapa: Record<CanalContato, string> = {
    WHATSAPP: 'WhatsApp',
    LIGACAO: 'Ligação',
    INSTAGRAM: 'Instagram',
    EMAIL: 'E-mail',
    PRESENCIAL: 'Presencial',
    OUTRO: 'Outro'
  };
  return mapa[canal] ?? canal;
}

export function extrairMensagemErro(err: unknown, padrao = 'Não foi possível concluir a operação.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.error && typeof err.error === 'object' && 'mensagem' in err.error) {
      return String(err.error.mensagem);
    }
    if (err.status === 0) {
      return 'Sem conexão com o servidor. Verifique sua internet ou se o backend está ativo.';
    }
  }
  return padrao;
}
