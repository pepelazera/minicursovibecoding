package com.agendafacil.service;

import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.dto.agendamento.AgendamentoResponse;
import com.agendafacil.dto.cliente.ClienteDetalheResponse;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.cliente.ClienteResponse;
import com.agendafacil.exception.ConflitoDadosException;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ClienteRepository;
import com.agendafacil.util.TelefoneUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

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
        String digitos = TelefoneUtils.extrairDigitosBusca(busca);
        String buscaDigitosPattern = digitos.isEmpty() ? buscaPattern : "%" + digitos + "%";
        return clienteRepository.buscarAtivos(usuarioId, buscaPattern, buscaDigitosPattern)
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
        String nome = request.nome().trim();
        String telefone = TelefoneUtils.normalizarObrigatorio(request.telefone());
        String email = normalizarEmail(request.email());
        String observacoes = limparOpcional(request.observacoes());

        Optional<Cliente> existenteOpt = clienteRepository.findByUsuarioIdAndTelefone(usuarioId, telefone);
        if (existenteOpt.isPresent()) {
            Cliente existente = existenteOpt.get();
            if (existente.isAtivo()) {
                throw new ConflitoDadosException("Já existe um cliente cadastrado com este telefone.");
            }
            existente.setAtivo(true);
            existente.setNome(nome);
            existente.setEmail(email);
            existente.setObservacoes(observacoes);
            return paraResponse(clienteRepository.save(existente));
        }

        Cliente cliente = new Cliente();
        cliente.setUsuario(usuario);
        cliente.setNome(nome);
        cliente.setTelefone(telefone);
        cliente.setEmail(email);
        cliente.setObservacoes(observacoes);
        cliente.setAtivo(true);

        return paraResponse(clienteRepository.save(cliente));
    }

    @Transactional
    public ClienteResponse atualizar(Long usuarioId, Long clienteId, ClienteRequest request) {
        Cliente cliente = buscarObrigatorio(usuarioId, clienteId);
        String telefone = TelefoneUtils.normalizarObrigatorio(request.telefone());

        clienteRepository.findByUsuarioIdAndTelefone(usuarioId, telefone).ifPresent(outro -> {
            if (!outro.getId().equals(clienteId)) {
                throw new ConflitoDadosException("Já existe outro cliente cadastrado com este telefone.");
            }
        });

        cliente.setNome(request.nome().trim());
        cliente.setTelefone(telefone);
        cliente.setEmail(normalizarEmail(request.email()));
        cliente.setObservacoes(limparOpcional(request.observacoes()));
        return paraResponse(clienteRepository.save(cliente));
    }

    @Transactional
    public Cliente buscarOuCriarOuReativarRapido(Usuario usuario, String nomeBruto, String telefoneBruto, String emailBruto) {
        String nome = nomeBruto.trim();
        String telefone = TelefoneUtils.normalizarObrigatorio(telefoneBruto);
        String email = normalizarEmail(emailBruto);

        Optional<Cliente> existenteOpt = clienteRepository.findByUsuarioIdAndTelefone(usuario.getId(), telefone);
        if (existenteOpt.isPresent()) {
            Cliente existente = existenteOpt.get();
            if (!existente.isAtivo()) {
                existente.setAtivo(true);
                existente.setNome(nome);
                existente.setEmail(email);
                return clienteRepository.save(existente);
            }
            if (!mesmoNome(existente.getNome(), nome)) {
                throw new ConflitoDadosException(
                        "Este telefone já pertence a " + existente.getNome() + ". Selecione o cliente na lista."
                );
            }
            if (existente.getEmail() == null || existente.getEmail().isBlank()) {
                // Cliente legado sem e-mail: aproveita o e-mail informado no cadastro rápido.
                existente.setEmail(email);
                return clienteRepository.save(existente);
            }
            return existente;
        }

        Cliente novo = new Cliente();
        novo.setUsuario(usuario);
        novo.setNome(nome);
        novo.setTelefone(telefone);
        novo.setEmail(email);
        novo.setAtivo(true);
        return clienteRepository.save(novo);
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

    static boolean mesmoNome(String nomeA, String nomeB) {
        return normalizarNomeComparacao(nomeA).equals(normalizarNomeComparacao(nomeB));
    }

    private static String normalizarNomeComparacao(String valor) {
        if (valor == null) {
            return "";
        }
        String semAcentos = Normalizer.normalize(valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return semAcentos.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    private String normalizarEmail(String valor) {
        String limpo = limparOpcional(valor);
        return limpo == null ? null : limpo.toLowerCase(Locale.ROOT);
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
