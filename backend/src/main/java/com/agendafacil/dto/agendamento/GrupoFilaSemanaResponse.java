package com.agendafacil.dto.agendamento;

import java.time.LocalDate;
import java.util.List;

public record GrupoFilaSemanaResponse(
        LocalDate inicioSemana,
        LocalDate fimSemana,
        String rotulo,
        List<AgendamentoResponse> agendamentos
) {
}
