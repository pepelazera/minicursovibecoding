package com.agendafacil.service;

import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.dto.agendamento.AgendamentoResponse;
import com.agendafacil.dto.cliente.ClienteDetalheResponse;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.cliente.ClienteResponse;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final UsuarioSupportService usuarioSupportService;
    private final Clock clock;

    public ClienteService(
            ClienteRepository clienteRepository,
            AgendamentoRepository agendamentoRepository,
            UsuarioSupportService usuarioSupportService,
            Clock clock
    ) {
        this.clienteRepository = clienteRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.usuarioSupportService = usuarioSupportService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ClienteResponse> listar(Long usuarioId, String busca) {
        String buscaPattern = (busca == null || busca.isBlank())
                ? "%"
                : "%" + busca.trim().toLowerCase() + "%";
        return clienteRepository.buscarAtivos(usuarioId, buscaPattern)
                .stream()
                .map(this::paraResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClienteDetalheResponse buscarDetalhe(Long usuarioId, Long clienteId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Cliente cliente = buscarObrigatorio(usuarioId, clienteId);
        Instant agora = Instant.now(clock);

        List<AgendamentoResponse> historico = agendamentoRepository.listarPorCliente(usuarioId, clienteId)
                .stream()
                .map(a -> AgendamentoMapper.paraResponse(a, zone, agora, false))
                .toList();

        return new ClienteDetalheResponse(
                cliente.getId(),
                cliente.getNome(),
                cliente.getTelefone(),
                cliente.getEmail(),
                cliente.getObservacoes(),
                cliente.getCriadoEm(),
                historico
        );
    }

    @Transactional
    public ClienteResponse criar(Long usuarioId, ClienteRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        Cliente cliente = new Cliente();
        cliente.setUsuario(usuario);
        cliente.setNome(request.nome().trim());
        cliente.setTelefone(request.telefone().trim());
        cliente.setEmail(limparOpcional(request.email()));
        cliente.setObservacoes(limparOpcional(request.observacoes()));
        cliente.setAtivo(true);

        return paraResponse(clienteRepository.save(cliente));
    }

    @Transactional
    public ClienteResponse atualizar(Long usuarioId, Long clienteId, ClienteRequest request) {
        Cliente cliente = buscarObrigatorio(usuarioId, clienteId);
        cliente.setNome(request.nome().trim());
        cliente.setTelefone(request.telefone().trim());
        cliente.setEmail(limparOpcional(request.email()));
        cliente.setObservacoes(limparOpcional(request.observacoes()));
        return paraResponse(clienteRepository.save(cliente));
    }

    @Transactional
    public void excluir(Long usuarioId, Long clienteId) {
        Cliente cliente = buscarObrigatorio(usuarioId, clienteId);
        if (agendamentoRepository.existsByClienteId(clienteId)) {
            cliente.setAtivo(false);
            clienteRepository.save(cliente);
        } else {
            clienteRepository.delete(cliente);
        }
    }

    public Cliente buscarObrigatorio(Long usuarioId, Long clienteId) {
        Cliente cliente = clienteRepository.findByIdAndUsuarioId(clienteId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado."));
        if (!cliente.isAtivo()) {
            throw new RecursoNaoEncontradoException("Cliente não encontrado.");
        }
        return cliente;
    }

    private String limparOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private ClienteResponse paraResponse(Cliente c) {
        return new ClienteResponse(
                c.getId(),
                c.getNome(),
                c.getTelefone(),
                c.getEmail(),
                c.getObservacoes(),
                c.getCriadoEm()
        );
    }
}
