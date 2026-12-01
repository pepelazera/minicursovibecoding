package com.agendafacil.dto.configuracao;

import com.agendafacil.domain.enums.RotuloCliente;

public record ConfiguracaoResponse(
        Long id,
        String nome,
        String email,
        String nomeNegocio,
        String fusoHorario,
        RotuloCliente rotuloCliente
) {
}
