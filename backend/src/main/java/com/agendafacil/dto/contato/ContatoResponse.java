package com.agendafacil.dto.contato;

import com.agendafacil.domain.enums.CanalContato;
import com.agendafacil.domain.enums.StatusContato;

import java.time.Instant;
import java.time.LocalDate;

public record ContatoResponse(
        Long id,
        Long clienteId,
        String nome,
        String telefone,
        CanalContato canal,
        String assunto,
        String observacoes,
        StatusContato status,
        String motivoInsucesso,
        Instant dataContato,
        LocalDate dataLocal,
        String dataFormatada,
        Instant resolvidoEm
) {
}
