package com.agendafacil.dto.agendamento;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NovoClienteRapidoRequest(
        @NotBlank(message = "O nome do cliente é obrigatório.")
        @Size(max = 120)
        String nome,

        @NotBlank(message = "O telefone do cliente é obrigatório.")
        @Size(max = 30)
        String telefone
) {
}
