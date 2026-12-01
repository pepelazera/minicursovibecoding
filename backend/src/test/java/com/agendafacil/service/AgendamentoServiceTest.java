package com.agendafacil.service;

import com.agendafacil.domain.entity.Agendamento;
import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Servico;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.dto.agendamento.*;
import com.agendafacil.exception.RegraNegocioException;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ClienteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.*;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgendamentoServiceTest {

    @Mock
    private AgendamentoRepository agendamentoRepository;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private ClienteService clienteService;

    @Mock
    private ServicoService servicoService;

    @Mock
    private UsuarioSupportService usuarioSupportService;

    private Clock clockFixo;
    private AgendamentoService agendamentoService;
    private Usuario usuario;
    private Cliente cliente;
    private Servico servico;
    private final ZoneId ZONA_SP = ZoneId.of("America/Sao_Paulo");

    @BeforeEach
    void setUp() {
        // Quarta-feira, 02/12/2026 às 14:00 no fuso de São Paulo (17:00 UTC)
        // Semana atual: Segunda 30/11/2026 00:00 até Domingo 06/12/2026 23:59:59 (-03:00)
        Instant instanteFixo = ZonedDateTime.of(2026, 12, 2, 14, 0, 0, 0, ZONA_SP).toInstant();
        clockFixo = Clock.fixed(instanteFixo, ZoneOffset.UTC);

        agendamentoService = new AgendamentoService(
                agendamentoRepository,
                clienteRepository,
                clienteService,
                servicoService,
                usuarioSupportService,
                clockFixo
        );

        usuario = new Usuario();
        usuario.setId(1L);
        usuario.setNome("Carlos");
        usuario.setEmail("carlos@teste.com");
        usuario.setNomeNegocio("Barbearia");
        usuario.setFusoHorario("America/Sao_Paulo");
        usuario.setRotuloCliente(RotuloCliente.CLIENTE);

        cliente = new Cliente();
        cliente.setId(10L);
        cliente.setUsuario(usuario);
        cliente.setNome("João Silva");
        cliente.setTelefone("(11) 99999-0000");

        servico = new Servico();
        servico.setId(20L);
        servico.setUsuario(usuario);
        servico.setNome("Corte");
        servico.setDuracaoMinutos(45);
        servico.setPreco(new BigDecimal("50.00"));
    }

    @Test
    @DisplayName("Domingo 23:59 no fuso do usuário deve ficar na semana atual (mesmo já sendo segunda 02:59 em UTC)")
    void domingo2359FicaNaSemanaAtualRespeitandoFuso() {
        when(usuarioSupportService.buscarUsuarioObrigatorio(1L)).thenReturn(usuario);
        when(usuarioSupportService.resolverZoneId(usuario)).thenReturn(ZONA_SP);

        Instant inicioEsperadoSemana = ZonedDateTime.of(2026, 11, 30, 0, 0, 0, 0, ZONA_SP).toInstant();
        Instant fimExclusivoEsperado = ZonedDateTime.of(2026, 12, 7, 0, 0, 0, 0, ZONA_SP).toInstant();

        // Domingo 06/12/2026 às 23:59 BRT = Segunda 07/12/2026 às 02:59 UTC!
        Instant domingo2359Brt = ZonedDateTime.of(2026, 12, 6, 23, 59, 0, 0, ZONA_SP).toInstant();
        Agendamento agDomingo = criarAgendamento(100L, domingo2359Brt, StatusAgendamento.AGENDADO);

        // Agendamento hoje mais cedo (10:00) -> deve vir com aguardandoBaixa = true
        Instant hojeCedo = ZonedDateTime.of(2026, 12, 2, 10, 0, 0, 0, ZONA_SP).toInstant();
        Agendamento agHojeCedo = criarAgendamento(101L, hojeCedo, StatusAgendamento.AGENDADO);

        when(agendamentoRepository.findByPeriodoEStatus(
                1L, StatusAgendamento.AGENDADO, inicioEsperadoSemana, fimExclusivoEsperado
        )).thenReturn(List.of(agHojeCedo, agDomingo));

        SemanaAgendaResponse semana = agendamentoService.obterSemanaAtual(1L);

        assertThat(semana.inicioSemana()).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(semana.fimSemana()).isEqualTo(LocalDate.of(2026, 12, 6));
        assertThat(semana.dias()).hasSize(7);

        DiaSemanaAgendaResponse diaQuarta = semana.dias().get(2);
        assertThat(diaQuarta.hoje()).isTrue();
        assertThat(diaQuarta.agendamentos()).hasSize(1);
        assertThat(diaQuarta.agendamentos().getFirst().aguardandoBaixa()).isTrue();

        DiaSemanaAgendaResponse diaDomingo = semana.dias().get(6);
        assertThat(diaDomingo.data()).isEqualTo(LocalDate.of(2026, 12, 6));
        assertThat(diaDomingo.agendamentos()).hasSize(1);
        assertThat(diaDomingo.agendamentos().getFirst().horarioInicio()).isEqualTo("23:59");
        assertThat(diaDomingo.agendamentos().getFirst().aguardandoBaixa()).isFalse();
    }

    @Test
    @DisplayName("Segunda 00:00 da semana seguinte no fuso do usuário deve ir para a fila de espera")
    void segunda0000DaSemanaSeguinteVaiParaFilaDeEspera() {
        ZoneId zonaManaus = ZoneId.of("America/Manaus"); // UTC-4
        usuario.setFusoHorario("America/Manaus");
        when(usuarioSupportService.buscarUsuarioObrigatorio(1L)).thenReturn(usuario);
        when(usuarioSupportService.resolverZoneId(usuario)).thenReturn(zonaManaus);

        Instant proximaSegundaManaus = ZonedDateTime.of(2026, 12, 7, 0, 0, 0, 0, zonaManaus).toInstant();
        Agendamento agSegunda0000 = criarAgendamento(200L, proximaSegundaManaus, StatusAgendamento.AGENDADO);

        when(agendamentoRepository.findAPartirDeEStatus(1L, StatusAgendamento.AGENDADO, proximaSegundaManaus))
                .thenReturn(List.of(agSegunda0000));

        List<GrupoFilaSemanaResponse> fila = agendamentoService.obterFilaEspera(1L);

        verify(agendamentoRepository).findAPartirDeEStatus(1L, StatusAgendamento.AGENDADO, proximaSegundaManaus);
        assertThat(fila).hasSize(1);
        assertThat(fila.getFirst().rotulo()).isEqualTo("Semana de 07/12 a 13/12");
        assertThat(fila.getFirst().agendamentos()).hasSize(1);
        assertThat(fila.getFirst().agendamentos().getFirst().horarioInicio()).isEqualTo("00:00");
    }

    @Test
    @DisplayName("Transições de status: concluir e desmarcar exigem AGENDADO, e reabrir volta para AGENDADO")
    void transicoesDeStatusValidasEInvalidas() {
        when(usuarioSupportService.buscarUsuarioObrigatorio(1L)).thenReturn(usuario);
        when(usuarioSupportService.resolverZoneId(usuario)).thenReturn(ZONA_SP);
        when(agendamentoRepository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));
        when(agendamentoRepository.buscarConflitos(eq(1L), any(), any(), any())).thenReturn(List.of());

        Instant horario = ZonedDateTime.of(2026, 12, 2, 16, 0, 0, 0, ZONA_SP).toInstant();
        Agendamento agendamento = criarAgendamento(300L, horario, StatusAgendamento.AGENDADO);
        when(agendamentoRepository.findDetailedByIdAndUsuarioId(300L, 1L)).thenReturn(Optional.of(agendamento));

        // 1. Concluir um AGENDADO -> CONCLUIDO
        AgendamentoResponse concluido = agendamentoService.concluir(1L, 300L);
        assertThat(concluido.status()).isEqualTo(StatusAgendamento.CONCLUIDO);
        assertThat(concluido.concluidoEm()).isNotNull();

        // 2. Tentar desmarcar um CONCLUIDO -> erro de regra de negócio
        assertThatThrownBy(() -> agendamentoService.desmarcar(1L, 300L, new DesmarcarRequest("Teste")))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("AGENDADO");

        // 3. Tentar concluir novamente um CONCLUIDO -> erro de regra de negócio
        assertThatThrownBy(() -> agendamentoService.concluir(1L, 300L))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("AGENDADO");

        // 4. Reabrir ("Desfazer") -> volta para AGENDADO e limpa concluidoEm
        AgendamentoResponse reaberto = agendamentoService.reabrir(1L, 300L);
        assertThat(reaberto.status()).isEqualTo(StatusAgendamento.AGENDADO);
        assertThat(reaberto.concluidoEm()).isNull();

        // 5. Agora AGENDADO pode ser desmarcado com motivo -> DESMARCADO
        AgendamentoResponse desmarcado = agendamentoService.desmarcar(1L, 300L, new DesmarcarRequest("Imprevisto"));
        assertThat(desmarcado.status()).isEqualTo(StatusAgendamento.DESMARCADO);
        assertThat(desmarcado.motivoCancelamento()).isEqualTo("Imprevisto");
        assertThat(desmarcado.desmarcadoEm()).isNotNull();

        // 6. Reabrir a partir de DESMARCADO -> volta para AGENDADO e limpa motivo/desmarcadoEm
        AgendamentoResponse reaberto2 = agendamentoService.reabrir(1L, 300L);
        assertThat(reaberto2.status()).isEqualTo(StatusAgendamento.AGENDADO);
        assertThat(reaberto2.motivoCancelamento()).isNull();
        assertThat(reaberto2.desmarcadoEm()).isNull();
    }

    private Agendamento criarAgendamento(Long id, Instant inicio, StatusAgendamento status) {
        Agendamento a = new Agendamento();
        a.setId(id);
        a.setUsuario(usuario);
        a.setCliente(cliente);
        a.setServico(servico);
        a.setInicio(inicio);
        a.setFim(inicio.plusSeconds(45 * 60L));
        a.setStatus(status);
        return a;
    }
}
