package com.agendafacil.service;

import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.dto.contato.ResumoContatosResponse;
import com.agendafacil.repository.ClienteRepository;
import com.agendafacil.repository.ContatoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContatoServiceTest {

    @Mock
    private ContatoRepository contatoRepository;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private UsuarioSupportService usuarioSupportService;

    private ContatoService contatoService;
    private Usuario usuario;
    private final ZoneId ZONA_SP = ZoneId.of("America/Sao_Paulo");

    @BeforeEach
    void setUp() {
        Instant instanteFixo = ZonedDateTime.of(2026, 11, 20, 15, 0, 0, 0, ZONA_SP).toInstant();
        Clock clock = Clock.fixed(instanteFixo, ZoneOffset.UTC);

        contatoService = new ContatoService(contatoRepository, clienteRepository, usuarioSupportService, clock);

        usuario = new Usuario();
        usuario.setId(7L);
        usuario.setFusoHorario("America/Sao_Paulo");
    }

    @Test
    @DisplayName("Deve contabilizar contatos por mês e por status e calcular taxa de sucesso corretamente")
    void deveContarContatosPorMesEPorStatusECalcularTaxaSucesso() {
        when(usuarioSupportService.buscarUsuarioObrigatorio(7L)).thenReturn(usuario);
        when(usuarioSupportService.resolverZoneId(usuario)).thenReturn(ZONA_SP);

        Instant inicioNov = ZonedDateTime.of(2026, 11, 1, 0, 0, 0, 0, ZONA_SP).toInstant();
        Instant inicioDez = ZonedDateTime.of(2026, 12, 1, 0, 0, 0, 0, ZONA_SP).toInstant();

        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.PENDENTE, inicioNov, inicioDez)).thenReturn(4L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.CONCLUIDO, inicioNov, inicioDez)).thenReturn(6L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.MAL_SUCEDIDO, inicioNov, inicioDez)).thenReturn(2L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoBefore(
                7L, StatusContato.PENDENTE, inicioNov)).thenReturn(3L);

        ResumoContatosResponse resumo = contatoService.obterResumoMensal(7L, "2026-11");

        assertThat(resumo.mes()).isEqualTo("2026-11");
        assertThat(resumo.pendentes()).isEqualTo(4L);
        assertThat(resumo.concluidos()).isEqualTo(6L);
        assertThat(resumo.malSucedidos()).isEqualTo(2L);
        assertThat(resumo.total()).isEqualTo(12L);
        // 6 / (6 + 2) = 75.0%
        assertThat(resumo.taxaSucesso()).isEqualTo(75.0);
        assertThat(resumo.pendentesMesesAnteriores()).isEqualTo(3L);
    }

    @Test
    @DisplayName("Taxa de sucesso deve ser 0.0 quando não houver contatos concluídos nem mal-sucedidos")
    void taxaSucessoZeroQuandoSoExistemPendentes() {
        when(usuarioSupportService.buscarUsuarioObrigatorio(7L)).thenReturn(usuario);
        when(usuarioSupportService.resolverZoneId(usuario)).thenReturn(ZONA_SP);

        Instant inicioNov = ZonedDateTime.of(2026, 11, 1, 0, 0, 0, 0, ZONA_SP).toInstant();
        Instant inicioDez = ZonedDateTime.of(2026, 12, 1, 0, 0, 0, 0, ZONA_SP).toInstant();

        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.PENDENTE, inicioNov, inicioDez)).thenReturn(5L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.CONCLUIDO, inicioNov, inicioDez)).thenReturn(0L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                7L, StatusContato.MAL_SUCEDIDO, inicioNov, inicioDez)).thenReturn(0L);
        when(contatoRepository.countByUsuarioIdAndStatusAndDataContatoBefore(
                7L, StatusContato.PENDENTE, inicioNov)).thenReturn(0L);

        ResumoContatosResponse resumo = contatoService.obterResumoMensal(7L, "2026-11");

        assertThat(resumo.total()).isEqualTo(5L);
        assertThat(resumo.taxaSucesso()).isEqualTo(0.0);
    }
}
