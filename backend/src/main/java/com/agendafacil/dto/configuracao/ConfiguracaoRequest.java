package com.agendafacil.dto.configuracao;

import com.agendafacil.domain.enums.RotuloCliente;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ConfiguracaoRequest(
        @NotBlank(message = "Seu nome é obrigatório.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @NotBlank(message = "O nome do negócio é obrigatório.")
        @Size(max = 150, message = "O nome do negócio deve ter no máximo 150 caracteres.")
        String nomeNegocio,

        @NotBlank(message = "O fuso horário é obrigatório.")
        String fusoHorario,

        @NotNull(message = "Escolha como deseja chamar quem é atendido.")
        RotuloCliente rotuloCliente
) {
}
