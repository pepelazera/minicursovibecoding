import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AgendamentoModalComponent } from './agendamento-modal.component';
import { AgendamentoModalService } from '../../core/services/agendamento-modal.service';

describe('AgendamentoModalComponent — conflito de telefone no cadastro rápido', () => {
  let httpMock: HttpTestingController;
  let modalService: AgendamentoModalService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AgendamentoModalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    modalService = TestBed.inject(AgendamentoModalService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('exibe no modal a mensagem do 409 quando o telefone já pertence a outro cliente ativo', () => {
    const fixture = TestBed.createComponent(AgendamentoModalComponent);
    modalService.abrirNovo({ dataInicial: '2026-12-15' });
    fixture.detectChanges();

    httpMock.expectOne('/api/clientes').flush([
      {
        id: 7,
        nome: 'Maria Silva',
        telefone: '+5511988887777',
        email: 'maria@teste.com',
        observacoes: null,
        criadoEm: '2026-12-01T12:00:00Z'
      }
    ]);
    httpMock.expectOne('/api/servicos?apenasAtivos=true').flush([
      { id: 3, nome: 'Corte', duracaoMinutos: 30, preco: 50, ativo: true }
    ]);
    httpMock
      .expectOne((req) => req.url === '/api/agendamentos/conflitos')
      .flush([]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.alternarModoNovoCliente();
    comp.novoClienteNome = 'Pedro Alves';
    comp.novoClienteTelefone = '(11) 98888-7777';
    comp.novoClienteEmail = 'pedro@teste.com';
    comp.salvar();

    const postReq = httpMock.expectOne('/api/agendamentos');
    expect(postReq.request.method).toBe('POST');
    postReq.flush(
      {
        timestamp: '2026-12-03T12:00:00Z',
        status: 409,
        erro: 'Conflito de dados',
        mensagem: 'Este telefone já pertence a Maria Silva. Selecione o cliente na lista.',
        campos: {}
      },
      { status: 409, statusText: 'Conflict' }
    );
    fixture.detectChanges();

    expect(comp.salvando()).toBeFalse();
    expect(modalService.contexto()).not.toBeNull();
    expect(comp.erro()).toBe(
      'Este telefone já pertence a Maria Silva. Selecione o cliente na lista.'
    );
    const textoRenderizado = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(textoRenderizado).toContain(
      'Este telefone já pertence a Maria Silva. Selecione o cliente na lista.'
    );
  });
});
