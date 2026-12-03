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

/**
 * Mesma regra do TelefoneUtils do backend: devolve o telefone brasileiro em E.164 (+55DDDNÚMERO)
 * ou null quando não for possível normalizar (ex.: sem DDD).
 */
export function normalizarTelefoneBr(valor: string | null | undefined): string | null {
  if (!valor) return null;
  let digitos = valor.replace(/\D/g, '');
  if (/^0[1-9][1-9]\d{8,9}$/.test(digitos)) {
    digitos = digitos.substring(1);
  }
  if (/^[1-9][1-9](9\d{8}|[2-9]\d{7})$/.test(digitos)) return `+55${digitos}`;
  if (/^55[1-9][1-9](9\d{8}|[2-9]\d{7})$/.test(digitos)) return `+${digitos}`;
  return null;
}

/** Validação simples de formato; a validação definitiva é a do backend (@Email). */
export function emailValido(valor: string | null | undefined): boolean {
  return !!valor && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

/** Compara dois nomes ignorando maiúsculas/minúsculas, acentos e espaços extras. */
export function mesmoNomeCliente(
  nomeA: string | null | undefined,
  nomeB: string | null | undefined
): boolean {
  const norm = (v: string | null | undefined) =>
    (v ?? '')
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  return norm(nomeA) === norm(nomeB);
}

/** Exibe +5511998123401 como (11) 99812-3401; valores fora do padrão aparecem como vieram. */
export function formatarTelefone(valor: string | null | undefined): string {
  if (!valor) return '';
  const normalizado = normalizarTelefoneBr(valor);
  if (!normalizado) return valor;
  const ddd = normalizado.substring(3, 5);
  const numero = normalizado.substring(5);
  const corte = numero.length - 4;
  return `(${ddd}) ${numero.substring(0, corte)}-${numero.substring(corte)}`;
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
