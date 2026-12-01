package com.agendafacil.dto.auth;

import com.agendafacil.domain.enums.RotuloCliente;

public record UsuarioResponse(
        Long id,
        String nome,
        String email,
        String nomeNegocio,
        String fusoHorario,
        RotuloCliente rotuloCliente
) {
}
