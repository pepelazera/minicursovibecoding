package com.agendafacil.exception;

import java.time.Instant;
import java.util.Map;

public record ErroResponse(
        Instant timestamp,
        int status,
        String erro,
        String mensagem,
        Map<String, String> campos
) {
    public static ErroResponse simples(int status, String erro, String mensagem) {
        return new ErroResponse(Instant.now(), status, erro, mensagem, Map.of());
    }
}
