package com.agendafacil.dto.auth;

import com.agendafacil.domain.enums.RotuloCliente;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CadastroRequest(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "Informe um e-mail válido.")
        String email,

        @NotBlank(message = "A senha é obrigatória.")
        @Size(min = 6, max = 100, message = "A senha deve ter no mínimo 6 caracteres.")
        String senha,

        @NotBlank(message = "O nome do negócio é obrigatório.")
        @Size(max = 150, message = "O nome do negócio deve ter no máximo 150 caracteres.")
        String nomeNegocio,

        String fusoHorario,

        RotuloCliente rotuloCliente
) {
}
