package com.agendafacil.dto.servico;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ServicoRequest(
        @NotBlank(message = "O nome do serviço é obrigatório.")
        @Size(max = 120, message = "O nome do serviço deve ter no máximo 120 caracteres.")
        String nome,

        @NotNull(message = "A duração padrão é obrigatória.")
        @Min(value = 5, message = "A duração mínima é de 5 minutos.")
        Integer duracaoMinutos,

        @DecimalMin(value = "0.00", message = "O preço não pode ser negativo.")
        BigDecimal preco,

        Boolean ativo
) {
}
