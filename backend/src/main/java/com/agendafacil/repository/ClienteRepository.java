package com.agendafacil.repository;

import com.agendafacil.domain.entity.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {

    Optional<Cliente> findByIdAndUsuarioId(Long id, Long usuarioId);

    Optional<Cliente> findByUsuarioIdAndTelefone(Long usuarioId, String telefone);

    @Query("""
            SELECT c FROM Cliente c
            WHERE c.usuario.id = :usuarioId
              AND c.ativo = true
              AND (
                  LOWER(c.nome) LIKE :buscaPattern
                  OR LOWER(c.telefone) LIKE :buscaPattern
                  OR c.telefone LIKE :buscaDigitosPattern
              )
            ORDER BY c.nome ASC
            """)
    List<Cliente> buscarAtivos(
            @Param("usuarioId") Long usuarioId,
            @Param("buscaPattern") String buscaPattern,
            @Param("buscaDigitosPattern") String buscaDigitosPattern
    );
}
