package com.agendafacil.service;

import com.agendafacil.domain.entity.Agendamento;
import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.dto.agendamento.AgendamentoResponse;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

public final class AgendamentoMapper {

    public static final DateTimeFormatter DD_MM = DateTimeFormatter.ofPattern("dd/MM");
    public static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private AgendamentoMapper() {
    }

    public static AgendamentoResponse paraResponse(
            Agendamento a,
            ZoneId zone,
            Instant agora,
            boolean conflitoHorario
    ) {
        ZonedDateTime inicioZoned = a.getInicio().atZone(zone);
        ZonedDateTime fimZoned = a.getFim().atZone(zone);
        int duracao = (int) Duration.between(a.getInicio(), a.getFim()).toMinutes();
        boolean aguardandoBaixa = a.getStatus() == StatusAgendamento.AGENDADO && a.getInicio().isBefore(agora);

        return new AgendamentoResponse(
                a.getId(),
                a.getCliente().getId(),
                a.getCliente().getNome(),
                a.getCliente().getTelefone(),
                a.getServico().getId(),
                a.getServico().getNome(),
                a.getServico().getPreco(),
                a.getInicio(),
                a.getFim(),
                inicioZoned.toLocalDate(),
                inicioZoned.format(DD_MM),
                inicioZoned.format(HH_MM),
                fimZoned.format(HH_MM),
                duracao,
                a.getStatus(),
                a.getMotivoCancelamento(),
                a.getObservacoes(),
                aguardandoBaixa,
                conflitoHorario,
                a.getConcluidoEm(),
                a.getDesmarcadoEm()
        );
    }
}
