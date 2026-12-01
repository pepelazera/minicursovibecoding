package com.agendafacil.repository;

import com.agendafacil.domain.entity.Agendamento;
import com.agendafacil.domain.enums.StatusAgendamento;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.id = :id AND a.usuario.id = :usuarioId
            """)
    Optional<Agendamento> findDetailedByIdAndUsuarioId(@Param("id") Long id, @Param("usuarioId") Long usuarioId);

    boolean existsByClienteId(Long clienteId);

    boolean existsByServicoId(Long servicoId);

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.usuario.id = :usuarioId
              AND a.status = :status
              AND a.inicio >= :de
              AND a.inicio < :ate
            ORDER BY a.inicio ASC
            """)
    List<Agendamento> findByPeriodoEStatus(
            @Param("usuarioId") Long usuarioId,
            @Param("status") StatusAgendamento status,
            @Param("de") Instant de,
            @Param("ate") Instant ate
    );

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.usuario.id = :usuarioId
              AND a.status = :status
              AND a.inicio >= :aPartirDe
            ORDER BY a.inicio ASC
            """)
    List<Agendamento> findAPartirDeEStatus(
            @Param("usuarioId") Long usuarioId,
            @Param("status") StatusAgendamento status,
            @Param("aPartirDe") Instant aPartirDe
    );

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.usuario.id = :usuarioId
              AND a.status = com.agendafacil.domain.enums.StatusAgendamento.AGENDADO
              AND a.inicio < :antesDe
            ORDER BY a.inicio ASC
            """)
    List<Agendamento> findSemBaixa(
            @Param("usuarioId") Long usuarioId,
            @Param("antesDe") Instant antesDe
    );

    @Query(
            value = """
                    SELECT a FROM Agendamento a
                    JOIN FETCH a.cliente c
                    JOIN FETCH a.servico s
                    WHERE a.usuario.id = :usuarioId
                      AND a.status = :status
                      AND a.inicio >= :de
                      AND a.inicio < :ate
                      AND LOWER(c.nome) LIKE :buscaPattern
                    ORDER BY a.inicio DESC
                    """,
            countQuery = """
                    SELECT COUNT(a) FROM Agendamento a
                    JOIN a.cliente c
                    WHERE a.usuario.id = :usuarioId
                      AND a.status = :status
                      AND a.inicio >= :de
                      AND a.inicio < :ate
                      AND LOWER(c.nome) LIKE :buscaPattern
                    """
    )
    Page<Agendamento> buscarHistorico(
            @Param("usuarioId") Long usuarioId,
            @Param("status") StatusAgendamento status,
            @Param("de") Instant de,
            @Param("ate") Instant ate,
            @Param("buscaPattern") String buscaPattern,
            Pageable pageable
    );

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.usuario.id = :usuarioId
              AND a.status = com.agendafacil.domain.enums.StatusAgendamento.AGENDADO
              AND a.inicio < :fim
              AND a.fim > :inicio
              AND a.id <> :ignorarId
            ORDER BY a.inicio ASC
            """)
    List<Agendamento> buscarConflitos(
            @Param("usuarioId") Long usuarioId,
            @Param("inicio") Instant inicio,
            @Param("fim") Instant fim,
            @Param("ignorarId") Long ignorarId
    );

    @Query("""
            SELECT a FROM Agendamento a
            JOIN FETCH a.cliente
            JOIN FETCH a.servico
            WHERE a.usuario.id = :usuarioId
              AND a.cliente.id = :clienteId
            ORDER BY a.inicio DESC
            """)
    List<Agendamento> listarPorCliente(
            @Param("usuarioId") Long usuarioId,
            @Param("clienteId") Long clienteId
    );

    long countByUsuarioIdAndStatusAndInicioBefore(Long usuarioId, StatusAgendamento status, Instant antesDe);

    long countByUsuarioIdAndStatusAndInicioGreaterThanEqual(Long usuarioId, StatusAgendamento status, Instant aPartirDe);

    long countByUsuarioIdAndStatusAndInicioGreaterThanEqualAndInicioLessThan(
            Long usuarioId, StatusAgendamento status, Instant de, Instant ate
    );
}
