package com.agendafacil.dto.contato;

import com.agendafacil.domain.enums.StatusContato;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AtualizarStatusContatoRequest(
        @NotNull(message = "O status é obrigatório.")
        StatusContato status,

        @Size(max = 500)
        String motivoInsucesso
) {
}
