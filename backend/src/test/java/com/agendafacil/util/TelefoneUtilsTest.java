package com.agendafacil.util;

import com.agendafacil.exception.RegraNegocioException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TelefoneUtilsTest {

    @ParameterizedTest
    @CsvSource({
            "'(11) 99812-3401', '+5511998123401'",
            "'11 99812 3401',   '+5511998123401'",
            "'011 99812-3401',  '+5511998123401'",
            "'021 3234-5678',   '+552132345678'",
            "'(21) 3234-5678',  '+552132345678'",
            "'55 11 99812-3401','+5511998123401'",
            "'552132345678',    '+552132345678'",
            "'+5511998123401',  '+5511998123401'"
    })
    @DisplayName("Deve normalizar telefones brasileiros fixos e móveis para E.164 (+55DDDNÚMERO)")
    void deveNormalizarTelefonesValidos(String entrada, String esperado) {
        assertThat(TelefoneUtils.normalizarObrigatorio(entrada)).isEqualTo(esperado);
        assertThat(TelefoneUtils.normalizarOuManterLegado(entrada)).isEqualTo(esperado);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",
            "   ",
            "000",
            "99812-3401",       // sem DDD (9 dígitos)
            "3234-5678",        // sem DDD (8 dígitos)
            "10998123401",      // DDD 10 inválido (dígito zero no DDD)
            "00998123401",      // DDD 00 inválido
            "11898123401",      // 11 dígitos sem começar com 9 após DDD
            "1112345678",       // fixo iniciando com 1 após DDD
            "+14155238886"      // outro país fora do padrão +55
    })
    @DisplayName("Deve rejeitar telefones inválidos ou sem DDD no cadastro/edição")
    void deveRejeitarTelefonesInvalidosNoFluxoObrigatorio(String invalido) {
        assertThatThrownBy(() -> TelefoneUtils.normalizarObrigatorio(invalido))
                .isInstanceOf(RegraNegocioException.class);
    }

    @Test
    @DisplayName("Na migração, telefone não normalizável deve ser preservado com trim sem lançar exceção")
    void devePreservarLegadoNaoNormalizavelNaMigracao() {
        assertThat(TelefoneUtils.normalizarOuManterLegado("  99812-3401  ")).isEqualTo("99812-3401");
        assertThat(TelefoneUtils.normalizarOuManterLegado("000")).isEqualTo("000");
    }

    @Test
    @DisplayName("Extração de dígitos para busca deve remover máscara e zero inicial de operadora")
    void deveExtrairDigitosParaBusca() {
        assertThat(TelefoneUtils.extrairDigitosBusca("(11) 99812-3401")).isEqualTo("11998123401");
        assertThat(TelefoneUtils.extrairDigitosBusca("011 99812")).isEqualTo("1199812");
        assertThat(TelefoneUtils.extrairDigitosBusca("Maria")).isEmpty();
    }
}
