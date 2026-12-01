package com.agendafacil.dto.agendamento;

import java.time.LocalDate;
import java.util.List;

public record SemanaAgendaResponse(
        LocalDate inicioSemana,
        LocalDate fimSemana,
        String rotuloSemana,
        String fusoHorario,
        List<DiaSemanaAgendaResponse> dias
) {
}
