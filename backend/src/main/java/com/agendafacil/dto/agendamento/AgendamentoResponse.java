package com.agendafacil.dto.agendamento;

import com.agendafacil.domain.enums.StatusAgendamento;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record AgendamentoResponse(
        Long id,
        Long clienteId,
        String clienteNome,
        String clienteTelefone,
        Long servicoId,
        String servicoNome,
        BigDecimal servicoPreco,
        Instant inicio,
        Instant fim,
        LocalDate data,
        String dataFormatada,
        String horarioInicio,
        String horarioFim,
        int duracaoMinutos,
        StatusAgendamento status,
        String motivoCancelamento,
        String observacoes,
        boolean aguardandoBaixa,
        boolean conflitoHorario,
        Instant concluidoEm,
        Instant desmarcadoEm
) {
}
