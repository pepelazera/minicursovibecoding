package com.agendafacil.service;

import com.agendafacil.domain.entity.Servico;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.dto.servico.ServicoRequest;
import com.agendafacil.dto.servico.ServicoResponse;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ServicoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ServicoService {

    private final ServicoRepository servicoRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final UsuarioSupportService usuarioSupportService;

    public ServicoService(
            ServicoRepository servicoRepository,
            AgendamentoRepository agendamentoRepository,
            UsuarioSupportService usuarioSupportService
    ) {
        this.servicoRepository = servicoRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.usuarioSupportService = usuarioSupportService;
    }

    @Transactional(readOnly = true)
    public List<ServicoResponse> listar(Long usuarioId, boolean apenasAtivos) {
        List<Servico> servicos = apenasAtivos
                ? servicoRepository.findByUsuarioIdAndAtivoTrueOrderByNomeAsc(usuarioId)
                : servicoRepository.findByUsuarioIdOrderByAtivoDescNomeAsc(usuarioId);
        return servicos.stream().map(this::paraResponse).toList();
    }

    @Transactional
    public ServicoResponse criar(Long usuarioId, ServicoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        Servico servico = new Servico();
        servico.setUsuario(usuario);
        servico.setNome(request.nome().trim());
        servico.setDuracaoMinutos(request.duracaoMinutos());
        servico.setPreco(request.preco());
        servico.setAtivo(request.ativo() == null || request.ativo());

        return paraResponse(servicoRepository.save(servico));
    }

    @Transactional
    public ServicoResponse atualizar(Long usuarioId, Long servicoId, ServicoRequest request) {
        Servico servico = buscarObrigatorio(usuarioId, servicoId);
        servico.setNome(request.nome().trim());
        servico.setDuracaoMinutos(request.duracaoMinutos());
        servico.setPreco(request.preco());
        if (request.ativo() != null) {
            servico.setAtivo(request.ativo());
        }
        return paraResponse(servicoRepository.save(servico));
    }

    @Transactional
    public void excluir(Long usuarioId, Long servicoId) {
        Servico servico = buscarObrigatorio(usuarioId, servicoId);
        if (agendamentoRepository.existsByServicoId(servicoId)) {
            servico.setAtivo(false);
            servicoRepository.save(servico);
        } else {
            servicoRepository.delete(servico);
        }
    }

    public Servico buscarObrigatorio(Long usuarioId, Long servicoId) {
        return servicoRepository.findByIdAndUsuarioId(servicoId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Serviço não encontrado."));
    }

    private ServicoResponse paraResponse(Servico s) {
        return new ServicoResponse(
                s.getId(),
                s.getNome(),
                s.getDuracaoMinutos(),
                s.getPreco(),
                s.isAtivo()
        );
    }
}
