package com.agendafacil.dto.auth;

public record AuthResponse(
        String token,
        UsuarioResponse usuario
) {
}
