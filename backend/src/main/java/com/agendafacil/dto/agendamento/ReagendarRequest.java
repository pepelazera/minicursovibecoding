package com.agendafacil.dto.agendamento;

import jakarta.validation.constraints.Min;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record ReagendarRequest(
        Instant inicio,
        LocalDate data,
        LocalTime horario,
        @Min(value = 5, message = "A duração mínima é de 5 minutos.")
        Integer duracaoMinutos
) {
}
