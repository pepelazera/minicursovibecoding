import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Agendamento,
  CanalContato,
  Cliente,
  ClienteDetalhe,
  Contato,
  DashboardResumo,
  GrupoFilaSemana,
  Pagina,
  ResumoContatos,
  RotuloCliente,
  SemanaAgenda,
  Servico,
  StatusAgendamento,
  StatusContato,
  Usuario
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  /** Incrementado sempre que um agendamento ou contato muda globalmente (ex: modal ou Desfazer) */
  readonly versaoDados = signal(0);

  notificarAtualizacao(): void {
    this.versaoDados.update((v) => v + 1);
  }

  // Dashboard
  obterDashboardResumo(): Observable<DashboardResumo> {
    return this.http.get<DashboardResumo>('/api/dashboard/resumo');
  }

  // Agendamentos
  obterSemana(): Observable<SemanaAgenda> {
    return this.http.get<SemanaAgenda>('/api/agendamentos/semana');
  }

  obterFila(): Observable<GrupoFilaSemana[]> {
    return this.http.get<GrupoFilaSemana[]>('/api/agendamentos/fila');
  }

  obterSemBaixa(): Observable<Agendamento[]> {
    return this.http.get<Agendamento[]>('/api/agendamentos/sem-baixa');
  }

  buscarHistorico(filtros: {
    status: 'CONCLUIDO' | 'DESMARCADO';
    de?: string;
    ate?: string;
    busca?: string;
    page?: number;
    size?: number;
  }): Observable<Pagina<Agendamento>> {
    let params = new HttpParams()
      .set('status', filtros.status)
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.de) params = params.set('de', filtros.de);
    if (filtros.ate) params = params.set('ate', filtros.ate);
    if (filtros.busca) params = params.set('busca', filtros.busca);
    return this.http.get<Pagina<Agendamento>>('/api/agendamentos/historico', { params });
  }

  verificarConflitos(dados: {
    data: string;
    horario: string;
    duracaoMinutos: number;
    ignorarId?: number | null;
  }): Observable<Agendamento[]> {
    let params = new HttpParams()
      .set('data', dados.data)
      .set('horario', dados.horario)
      .set('duracaoMinutos', String(dados.duracaoMinutos));
    if (dados.ignorarId) {
      params = params.set('ignorarId', String(dados.ignorarId));
    }
    return this.http.get<Agendamento[]>('/api/agendamentos/conflitos', { params });
  }

  criarAgendamento(payload: {
    clienteId?: number | null;
    novoCliente?: { nome: string; telefone: string; email: string } | null;
    servicoId: number;
    data: string;
    horario: string;
    duracaoMinutos: number;
    observacoes?: string | null;
  }): Observable<Agendamento> {
    return this.http.post<Agendamento>('/api/agendamentos', payload);
  }

  atualizarAgendamento(
    id: number,
    payload: {
      clienteId?: number | null;
      novoCliente?: { nome: string; telefone: string; email: string } | null;
      servicoId: number;
      data: string;
      horario: string;
      duracaoMinutos: number;
      observacoes?: string | null;
    }
  ): Observable<Agendamento> {
    return this.http.put<Agendamento>(`/api/agendamentos/${id}`, payload);
  }

  concluirAgendamento(id: number): Observable<Agendamento> {
    return this.http.patch<Agendamento>(`/api/agendamentos/${id}/concluir`, {});
  }

  desmarcarAgendamento(id: number, motivoCancelamento?: string): Observable<Agendamento> {
    return this.http.patch<Agendamento>(`/api/agendamentos/${id}/desmarcar`, {
      motivoCancelamento: motivoCancelamento || null
    });
  }

  reagendarAgendamento(
    id: number,
    dados: { data: string; horario: string; duracaoMinutos: number }
  ): Observable<Agendamento> {
    return this.http.patch<Agendamento>(`/api/agendamentos/${id}/reagendar`, dados);
  }

  reabrirAgendamento(id: number): Observable<Agendamento> {
    return this.http.patch<Agendamento>(`/api/agendamentos/${id}/reabrir`, {});
  }

  // Contatos
  listarContatos(mes: string, status?: StatusContato | null): Observable<Contato[]> {
    let params = new HttpParams().set('mes', mes);
    if (status) params = params.set('status', status);
    return this.http.get<Contato[]>('/api/contatos', { params });
  }

  obterResumoContatos(mes: string): Observable<ResumoContatos> {
    const params = new HttpParams().set('mes', mes);
    return this.http.get<ResumoContatos>('/api/contatos/resumo', { params });
  }

  listarContatosPendentesAntigos(): Observable<Contato[]> {
    return this.http.get<Contato[]>('/api/contatos/pendentes-antigos');
  }

  criarContato(payload: {
    clienteId?: number | null;
    nome: string;
    telefone: string;
    canal: CanalContato;
    assunto: string;
    observacoes?: string | null;
    dataContato: string;
    status: StatusContato;
    motivoInsucesso?: string | null;
  }): Observable<Contato> {
    return this.http.post<Contato>('/api/contatos', payload);
  }

  atualizarContato(
    id: number,
    payload: {
      clienteId?: number | null;
      nome: string;
      telefone: string;
      canal: CanalContato;
      assunto: string;
      observacoes?: string | null;
      dataContato: string;
      status: StatusContato;
      motivoInsucesso?: string | null;
    }
  ): Observable<Contato> {
    return this.http.put<Contato>(`/api/contatos/${id}`, payload);
  }

  alterarStatusContato(
    id: number,
    status: StatusContato,
    motivoInsucesso?: string | null
  ): Observable<Contato> {
    return this.http.patch<Contato>(`/api/contatos/${id}/status`, {
      status,
      motivoInsucesso: motivoInsucesso || null
    });
  }

  // Clientes
  listarClientes(busca?: string): Observable<Cliente[]> {
    let params = new HttpParams();
    if (busca) params = params.set('busca', busca);
    return this.http.get<Cliente[]>('/api/clientes', { params });
  }

  obterClienteDetalhe(id: number): Observable<ClienteDetalhe> {
    return this.http.get<ClienteDetalhe>(`/api/clientes/${id}`);
  }

  criarCliente(payload: {
    nome: string;
    telefone: string;
    email: string;
    observacoes?: string | null;
  }): Observable<Cliente> {
    return this.http.post<Cliente>('/api/clientes', payload);
  }

  atualizarCliente(
    id: number,
    payload: {
      nome: string;
      telefone: string;
      email: string;
      observacoes?: string | null;
    }
  ): Observable<Cliente> {
    return this.http.put<Cliente>(`/api/clientes/${id}`, payload);
  }

  excluirCliente(id: number): Observable<void> {
    return this.http.delete<void>(`/api/clientes/${id}`);
  }

  // Serviços
  listarServicos(apenasAtivos = false): Observable<Servico[]> {
    const params = new HttpParams().set('apenasAtivos', String(apenasAtivos));
    return this.http.get<Servico[]>('/api/servicos', { params });
  }

  criarServico(payload: {
    nome: string;
    duracaoMinutos: number;
    preco: number | null;
    ativo?: boolean;
  }): Observable<Servico> {
    return this.http.post<Servico>('/api/servicos', payload);
  }

  atualizarServico(
    id: number,
    payload: {
      nome: string;
      duracaoMinutos: number;
      preco: number | null;
      ativo?: boolean;
    }
  ): Observable<Servico> {
    return this.http.put<Servico>(`/api/servicos/${id}`, payload);
  }

  excluirServico(id: number): Observable<void> {
    return this.http.delete<void>(`/api/servicos/${id}`);
  }

  // Configurações
  obterConfiguracoes(): Observable<Usuario> {
    return this.http.get<Usuario>('/api/configuracoes');
  }

  atualizarConfiguracoes(payload: {
    nome: string;
    nomeNegocio: string;
    fusoHorario: string;
    rotuloCliente: RotuloCliente;
  }): Observable<Usuario> {
    return this.http.put<Usuario>('/api/configuracoes', payload);
  }
}
