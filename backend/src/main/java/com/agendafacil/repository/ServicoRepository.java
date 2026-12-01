package com.agendafacil.repository;

import com.agendafacil.domain.entity.Servico;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ServicoRepository extends JpaRepository<Servico, Long> {

    Optional<Servico> findByIdAndUsuarioId(Long id, Long usuarioId);

    List<Servico> findByUsuarioIdAndAtivoTrueOrderByNomeAsc(Long usuarioId);

    List<Servico> findByUsuarioIdOrderByAtivoDescNomeAsc(Long usuarioId);
}
