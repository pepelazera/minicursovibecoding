package com.agendafacil.dto.cliente;

import com.agendafacil.dto.agendamento.AgendamentoResponse;

import java.time.Instant;
import java.util.List;

public record ClienteDetalheResponse(
        Long id,
        String nome,
        String telefone,
        String email,
        String observacoes,
        Instant criadoEm,
        List<AgendamentoResponse> historicoAgendamentos
) {
}
