package db.migration;

import org.flywaydb.core.Flyway;
import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class V3NormalizarTelefonesMigrationTest {

    @Test
    @DisplayName("V3 (Java) e V4 (SQL) devem normalizar legados, preservar não normalizáveis/e-mails nulos e ativar UNIQUE")
    void deveExecutarMigracaoV3EV4PreservandoLegadosECriandoUnique() throws Exception {
        JdbcDataSource ds = new JdbcDataSource();
        ds.setURL("jdbc:h2:mem:mig_v3_" + UUID.randomUUID()
                + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1");
        ds.setUser("sa");
        ds.setPassword("");

        // 1. Executa apenas até V1 para simular banco já populado antes do deploy
        Flyway.configure()
                .dataSource(ds)
                .locations("classpath:db/migration")
                .target("1")
                .load()
                .migrate();

        long usuarioId;
        long idMascara;
        long idZeroInicial;
        long idComDdi;
        long idSemDddLegado;

        try (Connection conn = ds.getConnection()) {
            try (PreparedStatement psUser = conn.prepareStatement(
                    "INSERT INTO usuario (nome, email, senha_hash, nome_negocio) VALUES ('Teste', 't@t.com', 'hash', 'Negocio')",
                    PreparedStatement.RETURN_GENERATED_KEYS)) {
                psUser.executeUpdate();
                try (ResultSet keys = psUser.getGeneratedKeys()) {
                    keys.next();
                    usuarioId = keys.getLong(1);
                }
            }

            idMascara = inserirClienteLegado(conn, usuarioId, "Ana", "(11) 99812-3401", null);
            idZeroInicial = inserirClienteLegado(conn, usuarioId, "Bia", "021 98888-7777", "bia@email.com");
            idComDdi = inserirClienteLegado(conn, usuarioId, "Caio", "55 31 3222-4444", null);
            idSemDddLegado = inserirClienteLegado(conn, usuarioId, "Legado Sem DDD", "  9999-0000  ", null);
        }

        // 2. Roda as migrações restantes (V3 Java + V4 SQL)
        Flyway.configure()
                .dataSource(ds)
                .locations("classpath:db/migration")
                .load()
                .migrate();

        try (Connection conn = ds.getConnection()) {
            assertCliente(conn, idMascara, "+5511998123401", null);
            assertCliente(conn, idZeroInicial, "+5521988887777", "bia@email.com");
            assertCliente(conn, idComDdi, "+553132224444", null);
            assertCliente(conn, idSemDddLegado, "9999-0000", null);

            // 3. Verifica que a constraint UNIQUE (usuario_id, telefone) está ativa após V4
            assertThatThrownBy(() -> inserirClienteLegado(conn, usuarioId, "Duplicado", "+5511998123401", null))
                    .isInstanceOf(SQLException.class);
        }
    }

    private long inserirClienteLegado(Connection conn, long usuarioId, String nome, String telefone, String email) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO cliente (usuario_id, nome, telefone, email) VALUES (?, ?, ?, ?)",
                PreparedStatement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, usuarioId);
            ps.setString(2, nome);
            ps.setString(3, telefone);
            ps.setString(4, email);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return keys.getLong(1);
            }
        }
    }

    private void assertCliente(Connection conn, long id, String telefoneEsperado, String emailEsperado) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT telefone, email FROM cliente WHERE id = ?")) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getString("telefone")).isEqualTo(telefoneEsperado);
                assertThat(rs.getString("email")).isEqualTo(emailEsperado);
            }
        }
    }
}
