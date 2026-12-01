export type RotuloCliente = 'CLIENTE' | 'PACIENTE' | 'ALUNO';
export type StatusAgendamento = 'AGENDADO' | 'CONCLUIDO' | 'DESMARCADO';
export type StatusContato = 'PENDENTE' | 'CONCLUIDO' | 'MAL_SUCEDIDO';
export type CanalContato = 'WHATSAPP' | 'LIGACAO' | 'INSTAGRAM' | 'EMAIL' | 'PRESENCIAL' | 'OUTRO';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  nomeNegocio: string;
  fusoHorario: string;
  rotuloCliente: RotuloCliente;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface Servico {
  id: number;
  nome: string;
  duracaoMinutos: number;
  preco: number | null;
  ativo: boolean;
}

export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  email: string | null;
  observacoes: string | null;
  criadoEm: string;
}

export interface ClienteDetalhe extends Cliente {
  historicoAgendamentos: Agendamento[];
}

export interface Agendamento {
  id: number;
  clienteId: number;
  clienteNome: string;
  clienteTelefone: string;
  servicoId: number;
  servicoNome: string;
  servicoPreco: number | null;
  inicio: string;
  fim: string;
  data: string;
  dataFormatada: string;
  horarioInicio: string;
  horarioFim: string;
  duracaoMinutos: number;
  status: StatusAgendamento;
  motivoCancelamento: string | null;
  observacoes: string | null;
  aguardandoBaixa: boolean;
  conflitoHorario: boolean;
  concluidoEm: string | null;
  desmarcadoEm: string | null;
}

export interface DiaSemanaAgenda {
  data: string;
  diaSemana: string;
  diaCurto: string;
  dataFormatada: string;
  hoje: boolean;
  agendamentos: Agendamento[];
}

export interface SemanaAgenda {
  inicioSemana: string;
  fimSemana: string;
  rotuloSemana: string;
  fusoHorario: string;
  dias: DiaSemanaAgenda[];
}

export interface GrupoFilaSemana {
  inicioSemana: string;
  fimSemana: string;
  rotulo: string;
  agendamentos: Agendamento[];
}

export interface Pagina<T> {
  conteudo: T[];
  pagina: number;
  tamanho: number;
  totalElementos: number;
  totalPaginas: number;
  ultima: boolean;
}

export interface Contato {
  id: number;
  clienteId: number | null;
  nome: string;
  telefone: string;
  canal: CanalContato;
  assunto: string;
  observacoes: string | null;
  status: StatusContato;
  motivoInsucesso: string | null;
  dataContato: string;
  dataLocal: string;
  dataFormatada: string;
  resolvidoEm: string | null;
}

export interface ResumoContatos {
  mes: string;
  total: number;
  pendentes: number;
  concluidos: number;
  malSucedidos: number;
  taxaSucesso: number;
  pendentesMesesAnteriores: number;
}

export interface ContatosMesGraficoItem {
  mes: string;
  rotulo: string;
  pendentes: number;
  concluidos: number;
  malSucedidos: number;
  total: number;
}

export interface DashboardResumo {
  agendamentosHojeTotal: number;
  proximosHoje: Agendamento[];
  restantesNaSemana: number;
  totalFilaEspera: number;
  concluidosNoMes: number;
  desmarcadosNoMes: number;
  contatosDoMes: ResumoContatos;
  agendamentosSemBaixa: number;
  contatosPendentesAntigos: number;
  ultimosSeisMesesContatos: ContatosMesGraficoItem[];
}
