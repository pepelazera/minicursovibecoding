package com.agendafacil.repository;

import com.agendafacil.domain.entity.Contato;
import com.agendafacil.domain.enums.StatusContato;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ContatoRepository extends JpaRepository<Contato, Long> {

    @Query("""
            SELECT c FROM Contato c
            LEFT JOIN FETCH c.cliente
            WHERE c.id = :id AND c.usuario.id = :usuarioId
            """)
    Optional<Contato> findDetailedByIdAndUsuarioId(@Param("id") Long id, @Param("usuarioId") Long usuarioId);

    @Query("""
            SELECT c FROM Contato c
            LEFT JOIN FETCH c.cliente
            WHERE c.usuario.id = :usuarioId
              AND c.dataContato >= :de
              AND c.dataContato < :ate
            ORDER BY c.dataContato DESC
            """)
    List<Contato> listarPorPeriodo(
            @Param("usuarioId") Long usuarioId,
            @Param("de") Instant de,
            @Param("ate") Instant ate
    );

    @Query("""
            SELECT c FROM Contato c
            LEFT JOIN FETCH c.cliente
            WHERE c.usuario.id = :usuarioId
              AND c.dataContato >= :de
              AND c.dataContato < :ate
              AND c.status = :status
            ORDER BY c.dataContato DESC
            """)
    List<Contato> listarPorPeriodoEStatus(
            @Param("usuarioId") Long usuarioId,
            @Param("de") Instant de,
            @Param("ate") Instant ate,
            @Param("status") StatusContato status
    );

    @Query("""
            SELECT c FROM Contato c
            LEFT JOIN FETCH c.cliente
            WHERE c.usuario.id = :usuarioId
              AND c.status = com.agendafacil.domain.enums.StatusContato.PENDENTE
              AND c.dataContato < :antesDe
            ORDER BY c.dataContato ASC
            """)
    List<Contato> listarPendentesAntigos(
            @Param("usuarioId") Long usuarioId,
            @Param("antesDe") Instant antesDe
    );

    long countByUsuarioIdAndStatusAndDataContatoBefore(
            Long usuarioId, StatusContato status, Instant antesDe
    );

    long countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
            Long usuarioId, StatusContato status, Instant de, Instant ate
    );
}
