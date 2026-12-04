import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { AgendamentoModalService } from './core/services/agendamento-modal.service';
import { ToastService } from './core/services/toast.service';
import { LoginComponent } from './features/auth/login.component';
import { AgendamentoModalComponent } from './shared/components/agendamento-modal.component';
import { ShellComponent } from './shared/components/shell.component';
import { formatarDataBrCompleta, deslocarMes } from './shared/utils/format.utils';

describe('Agenda Fácil Frontend — Rótulos Dinâmicos, Toast Desfazer e Utilitários', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])]
    });
  });

  it('deve alternar dinamicamente o rótulo entre Cliente, Paciente e Aluno', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.rotuloSingular()).toBe('Cliente');
    expect(auth.rotuloPlural()).toBe('Clientes');

    auth.atualizarUsuarioLocal({
      id: 1,
      nome: 'Dra. Ana',
      email: 'ana@clinica.com',
      nomeNegocio: 'Clínica Ana',
      fusoHorario: 'America/Sao_Paulo',
      rotuloCliente: 'PACIENTE'
    });
    expect(auth.rotuloSingular()).toBe('Paciente');
    expect(auth.rotuloPlural()).toBe('Pacientes');

    auth.atualizarUsuarioLocal({
      id: 1,
      nome: 'Paulo',
      email: 'paulo@studio.com',
      nomeNegocio: 'Studio',
      fusoHorario: 'America/Sao_Paulo',
      rotuloCliente: 'ALUNO'
    });
    expect(auth.rotuloSingular()).toBe('Aluno');
    expect(auth.rotuloPlural()).toBe('Alunos');
  });

  it('deve disparar a ação Desfazer no ToastService e remover o toast', () => {
    const toast = TestBed.inject(ToastService);
    let desfeito = false;

    toast.mostrar('Agendamento concluído', 'sucesso', {
      acaoTexto: 'Desfazer',
      acao: () => {
        desfeito = true;
      }
    });

    expect(toast.toasts().length).toBe(1);
    toast.executarAcao(toast.toasts()[0]);
    expect(desfeito).toBeTrue();
    expect(toast.toasts().length).toBe(0);
  });

  it('deve formatar datas no padrão brasileiro e navegar entre meses corretamente', () => {
    expect(formatarDataBrCompleta('2026-11-30')).toBe('30/11/2026');
    expect(deslocarMes('2026-11', -1)).toBe('2026-10');
    expect(deslocarMes('2026-12', 1)).toBe('2027-01');
  });
});

describe('Bloco 0 — Login, Shell Mobile e Carregamento do Modal de Agendamento', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent, ShellComponent, AgendamentoModalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('oculta o botão demo em produção, exibe em dev e mostra spinner alinhado ao entrar', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;

    comp.exibirDemo = false;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Usar conta de demonstração');

    comp.exibirDemo = true;
    comp.carregando.set(true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Usar conta de demonstração');
    expect(el.textContent).toContain('Entrando...');
    expect(el.querySelector('button[type="submit"] svg.animate-spin')).not.toBeNull();
  });

  it('exibe botão Sair da conta no header mobile do ShellComponent e aciona logout', () => {
    const auth = TestBed.inject(AuthService);
    const logoutSpy = spyOn(auth, 'logout');
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();

    const btnSair = (fixture.nativeElement as HTMLElement).querySelector(
      'header button[aria-label="Sair da conta"]'
    ) as HTMLButtonElement | null;
    expect(btnSair).not.toBeNull();
    btnSair?.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
  });

  it('mostra estado de carregando antes de abrir selects de Cliente e Serviço no modal', () => {
    const modalService = TestBed.inject(AgendamentoModalService);
    const fixture = TestBed.createComponent(AgendamentoModalComponent);
    modalService.abrirNovo({ dataInicial: '2026-12-15' });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Carregando clientes...');
    expect(el.textContent).toContain('Carregando serviços...');
    expect(el.querySelector('select[name="clienteId"]')).toBeNull();
    expect(el.querySelector('select[name="servicoId"]')).toBeNull();

    httpMock.expectOne('/api/clientes').flush([
      {
        id: 1,
        nome: 'Ana',
        telefone: '(11) 99999-0000',
        email: 'ana@teste.com',
        observacoes: null,
        criadoEm: '2026-12-01T12:00:00Z'
      }
    ]);
    httpMock.expectOne('/api/servicos?apenasAtivos=true').flush([
      { id: 2, nome: 'Corte', duracaoMinutos: 30, preco: 50, ativo: true }
    ]);
    httpMock.expectOne((req) => req.url === '/api/agendamentos/conflitos').flush([]);
    fixture.detectChanges();

    expect(el.querySelector('select[name="clienteId"]')).not.toBeNull();
    expect(el.querySelector('select[name="servicoId"]')).not.toBeNull();
  });
});
