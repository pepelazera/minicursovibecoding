package com.agendafacil.dto.cliente;

import java.time.Instant;

public record ClienteResponse(
        Long id,
        String nome,
        String telefone,
        String email,
        String observacoes,
        Instant criadoEm
) {
}
