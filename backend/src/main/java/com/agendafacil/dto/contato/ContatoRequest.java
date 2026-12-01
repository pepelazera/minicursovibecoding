package com.agendafacil.dto.contato;

import com.agendafacil.domain.enums.CanalContato;
import com.agendafacil.domain.enums.StatusContato;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public record ContatoRequest(
        Long clienteId,

        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 120)
        String nome,

        @NotBlank(message = "O telefone é obrigatório.")
        @Size(max = 30)
        String telefone,

        @NotNull(message = "Selecione o canal de contato.")
        CanalContato canal,

        @NotBlank(message = "O assunto é obrigatório.")
        @Size(max = 200)
        String assunto,

        @Size(max = 1000)
        String observacoes,

        LocalDate dataContato,

        Instant dataContatoInstant,

        StatusContato status,

        @Size(max = 500)
        String motivoInsucesso
) {
}
