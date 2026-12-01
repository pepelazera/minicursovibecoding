package com.agendafacil.dto.agendamento;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record AgendamentoRequest(
        Long clienteId,

        @Valid
        NovoClienteRapidoRequest novoCliente,

        @NotNull(message = "O serviço é obrigatório.")
        Long servicoId,

        Instant inicio,

        LocalDate data,

        LocalTime horario,

        @Min(value = 5, message = "A duração mínima é de 5 minutos.")
        Integer duracaoMinutos,

        @Size(max = 1000, message = "A observação deve ter no máximo 1000 caracteres.")
        String observacoes
) {
}
