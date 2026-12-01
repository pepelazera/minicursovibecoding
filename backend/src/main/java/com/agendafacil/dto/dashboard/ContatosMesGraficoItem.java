package com.agendafacil.dto.dashboard;

public record ContatosMesGraficoItem(
        String mes,
        String rotulo,
        long pendentes,
        long concluidos,
        long malSucedidos,
        long total
) {
}
