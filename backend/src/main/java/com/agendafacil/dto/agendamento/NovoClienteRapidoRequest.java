package com.agendafacil.dto.agendamento;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NovoClienteRapidoRequest(
        @NotBlank(message = "O nome do cliente é obrigatório.")
        @Size(max = 120)
        String nome,

        @NotBlank(message = "O telefone do cliente é obrigatório.")
        @Size(max = 30)
        String telefone,

        @NotBlank(message = "O e-mail do cliente é obrigatório.")
        @Email(message = "Informe um e-mail válido.")
        @Size(max = 254, message = "O e-mail deve ter no máximo 254 caracteres.")
        String email
) {
}
