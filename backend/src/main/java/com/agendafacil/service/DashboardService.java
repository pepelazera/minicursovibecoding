package com.agendafacil.service;

import com.agendafacil.domain.entity.Agendamento;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.dto.agendamento.AgendamentoResponse;
import com.agendafacil.dto.contato.ResumoContatosResponse;
import com.agendafacil.dto.dashboard.ContatosMesGraficoItem;
import com.agendafacil.dto.dashboard.DashboardResumoResponse;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ContatoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;

@Service
public class DashboardService {

    private static final String[] MESES_CURTOS = {
            "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
            "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    };

    private final AgendamentoRepository agendamentoRepository;
    private final ContatoRepository contatoRepository;
    private final ContatoService contatoService;
    private final UsuarioSupportService usuarioSupportService;
    private final Clock clock;

    public DashboardService(
            AgendamentoRepository agendamentoRepository,
            ContatoRepository contatoRepository,
            ContatoService contatoService,
            UsuarioSupportService usuarioSupportService,
            Clock clock
    ) {
        this.agendamentoRepository = agendamentoRepository;
        this.contatoRepository = contatoRepository;
        this.contatoService = contatoService;
        this.usuarioSupportService = usuarioSupportService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardResumoResponse obterResumo(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        LocalDate hojeLocal = agora.atZone(zone).toLocalDate();
        Instant inicioHoje = hojeLocal.atStartOfDay(zone).toInstant();
        Instant fimHoje = hojeLocal.plusDays(1).atStartOfDay(zone).toInstant();

        LocalDate segundaAtual = hojeLocal.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        Instant inicioSemanaAtual = segundaAtual.atStartOfDay(zone).toInstant();
        Instant inicioProximaSemana = segundaAtual.plusWeeks(1).atStartOfDay(zone).toInstant();

        YearMonth mesAtual = YearMonth.from(hojeLocal);
        Instant inicioMesAtual = mesAtual.atDay(1).atStartOfDay(zone).toInstant();
        Instant inicioProximoMes = mesAtual.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

        List<Agendamento> agendadosHoje = agendamentoRepository.findByPeriodoEStatus(
                usuarioId, StatusAgendamento.AGENDADO, inicioHoje, fimHoje
        );
        List<AgendamentoResponse> proximosHoje = agendadosHoje.stream()
                .map(a -> AgendamentoMapper.paraResponse(a, zone, agora, false))
                .toList();

        long restantesNaSemana = agendamentoRepository.countByUsuarioIdAndStatusAndInicioGreaterThanEqualAndInicioLessThan(
                usuarioId, StatusAgendamento.AGENDADO, agora, inicioProximaSemana
        );

        long totalFilaEspera = agendamentoRepository.countByUsuarioIdAndStatusAndInicioGreaterThanEqual(
                usuarioId, StatusAgendamento.AGENDADO, inicioProximaSemana
        );

        long concluidosNoMes = agendamentoRepository.countByUsuarioIdAndStatusAndInicioGreaterThanEqualAndInicioLessThan(
                usuarioId, StatusAgendamento.CONCLUIDO, inicioMesAtual, inicioProximoMes
        );

        long desmarcadosNoMes = agendamentoRepository.countByUsuarioIdAndStatusAndInicioGreaterThanEqualAndInicioLessThan(
                usuarioId, StatusAgendamento.DESMARCADO, inicioMesAtual, inicioProximoMes
        );

        long agendamentosSemBaixa = agendamentoRepository.countByUsuarioIdAndStatusAndInicioBefore(
                usuarioId, StatusAgendamento.AGENDADO, inicioSemanaAtual
        );

        ResumoContatosResponse contatosDoMes = contatoService.obterResumoMensal(usuarioId, mesAtual.toString());

        List<ContatosMesGraficoItem> serieSeisMeses = new ArrayList<>(6);
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = mesAtual.minusMonths(i);
            Instant de = ym.atDay(1).atStartOfDay(zone).toInstant();
            Instant ate = ym.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

            long pend = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                    usuarioId, StatusContato.PENDENTE, de, ate
            );
            long conc = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                    usuarioId, StatusContato.CONCLUIDO, de, ate
            );
            long mal = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                    usuarioId, StatusContato.MAL_SUCEDIDO, de, ate
            );

            String rotulo = MESES_CURTOS[ym.getMonthValue() - 1] + "/" + String.valueOf(ym.getYear()).substring(2);
            serieSeisMeses.add(new ContatosMesGraficoItem(
                    ym.toString(),
                    rotulo,
                    pend,
                    conc,
                    mal,
                    pend + conc + mal
            ));
        }

        return new DashboardResumoResponse(
                agendadosHoje.size(),
                proximosHoje,
                restantesNaSemana,
                totalFilaEspera,
                concluidosNoMes,
                desmarcadosNoMes,
                contatosDoMes,
                agendamentosSemBaixa,
                contatosDoMes.pendentesMesesAnteriores(),
                serieSeisMeses
        );
    }
}
