package com.agendafacil.dto.dashboard;

import com.agendafacil.dto.agendamento.AgendamentoResponse;
import com.agendafacil.dto.contato.ResumoContatosResponse;

import java.util.List;

public record DashboardResumoResponse(
        long agendamentosHojeTotal,
        List<AgendamentoResponse> proximosHoje,
        long restantesNaSemana,
        long totalFilaEspera,
        long concluidosNoMes,
        long desmarcadosNoMes,
        ResumoContatosResponse contatosDoMes,
        long agendamentosSemBaixa,
        long contatosPendentesAntigos,
        List<ContatosMesGraficoItem> ultimosSeisMesesContatos
) {
}
