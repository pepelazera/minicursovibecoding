package com.agendafacil.dto.agendamento;

import jakarta.validation.constraints.Size;

public record DesmarcarRequest(
        @Size(max = 500, message = "O motivo deve ter no máximo 500 caracteres.")
        String motivoCancelamento
) {
}
