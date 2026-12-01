import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { ToastService } from './core/services/toast.service';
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
