package com.agendafacil.dto.contato;

public record ResumoContatosResponse(
        String mes,
        long total,
        long pendentes,
        long concluidos,
        long malSucedidos,
        double taxaSucesso,
        long pendentesMesesAnteriores
) {
}
