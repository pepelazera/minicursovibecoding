package com.agendafacil.dto.agendamento;

import java.time.LocalDate;
import java.util.List;

public record DiaSemanaAgendaResponse(
        LocalDate data,
        String diaSemana,
        String diaCurto,
        String dataFormatada,
        boolean hoje,
        List<AgendamentoResponse> agendamentos
) {
}
