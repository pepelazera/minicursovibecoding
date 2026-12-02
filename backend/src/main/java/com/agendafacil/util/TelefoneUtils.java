package com.agendafacil.util;

import com.agendafacil.exception.RegraNegocioException;

import java.util.Optional;
import java.util.regex.Pattern;

public final class TelefoneUtils {

    private static final Pattern NAO_DIGITOS = Pattern.compile("[^0-9]");
    private static final Pattern ZERO_OPERADORA_DDD_BR = Pattern.compile("^0[1-9][1-9][0-9]{8,9}$");
    private static final Pattern ZERO_OPERADORA_BUSCA_BR = Pattern.compile("^0[1-9][1-9].*");
    private static final Pattern NACIONAL_BR = Pattern.compile("^[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$");
    private static final Pattern COM_DDI_55_BR = Pattern.compile("^55[1-9][1-9](9[0-9]{8}|[2-9][0-9]{7})$");

    private TelefoneUtils() {
    }

    /**
     * Normaliza um telefone brasileiro válido para E.164 (+55DDDNÚMERO) ou lança erro de regra de negócio.
     */
    public static String normalizarObrigatorio(String valor) {
        return tentarNormalizar(valor)
                .orElseThrow(() -> new RegraNegocioException(
                        "Telefone inválido. Informe DDD + número válido (ex.: (11) 99999-9999 ou +5511999999999)."
                ));
    }

    /**
     * Usado na migração de dados legados: aplica a mesma regra de normalização e,
     * caso o telefone não possa ser normalizado com segurança, preserva o texto original (trim) sem descartar.
     */
    public static String normalizarOuManterLegado(String valor) {
        String original = valor == null ? "" : valor.trim();
        return tentarNormalizar(original).orElse(original);
    }

    /**
     * Extrai apenas os dígitos (removendo eventual zero inicial antes do DDD) para buscas flexíveis.
     */
    public static String extrairDigitosBusca(String valor) {
        if (valor == null || valor.isBlank()) {
            return "";
        }
        String digitosBrutos = NAO_DIGITOS.matcher(valor.trim()).replaceAll("");
        if (ZERO_OPERADORA_BUSCA_BR.matcher(digitosBrutos).matches()) {
            return digitosBrutos.substring(1);
        }
        return digitosBrutos;
    }

    public static Optional<String> tentarNormalizar(String valor) {
        if (valor == null) {
            return Optional.empty();
        }
        String telOriginal = valor.trim();
        if (telOriginal.isEmpty()) {
            return Optional.empty();
        }

        String digitosBrutos = NAO_DIGITOS.matcher(telOriginal).replaceAll("");
        String digitos = ZERO_OPERADORA_DDD_BR.matcher(digitosBrutos).matches()
                ? digitosBrutos.substring(1)
                : digitosBrutos;

        if (NACIONAL_BR.matcher(digitos).matches()) {
            return Optional.of("+55" + digitos);
        }
        if (COM_DDI_55_BR.matcher(digitos).matches()) {
            return Optional.of("+" + digitos);
        }
        return Optional.empty();
    }
}
