package com.agendafacil.dto.servico;

import java.math.BigDecimal;

public record ServicoResponse(
        Long id,
        String nome,
        Integer duracaoMinutos,
        BigDecimal preco,
        boolean ativo
) {
}
