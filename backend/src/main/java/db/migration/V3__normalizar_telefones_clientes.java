package db.migration;

import com.agendafacil.util.TelefoneUtils;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

public class V3__normalizar_telefones_clientes extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        Map<Long, String> atualizacoes = new LinkedHashMap<>();

        try (PreparedStatement select = context.getConnection()
                .prepareStatement("SELECT id, telefone FROM cliente ORDER BY id ASC");
             ResultSet rs = select.executeQuery()) {
            while (rs.next()) {
                long id = rs.getLong("id");
                String atual = rs.getString("telefone");
                String normalizado = TelefoneUtils.normalizarOuManterLegado(atual);
                if (!Objects.equals(atual, normalizado)) {
                    atualizacoes.put(id, normalizado);
                }
            }
        }

        if (atualizacoes.isEmpty()) {
            return;
        }

        try (PreparedStatement update = context.getConnection()
                .prepareStatement("UPDATE cliente SET telefone = ? WHERE id = ?")) {
            for (Map.Entry<Long, String> entry : atualizacoes.entrySet()) {
                update.setString(1, entry.getValue());
                update.setLong(2, entry.getKey());
                update.addBatch();
            }
            update.executeBatch();
        }
    }
}
