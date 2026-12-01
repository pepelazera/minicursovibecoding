package com.agendafacil.service;

import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Contato;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.dto.contato.AtualizarStatusContatoRequest;
import com.agendafacil.dto.contato.ContatoRequest;
import com.agendafacil.dto.contato.ContatoResponse;
import com.agendafacil.dto.contato.ResumoContatosResponse;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.exception.RegraNegocioException;
import com.agendafacil.repository.ClienteRepository;
import com.agendafacil.repository.ContatoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
public class ContatoService {

    private final ContatoRepository contatoRepository;
    private final ClienteRepository clienteRepository;
    private final UsuarioSupportService usuarioSupportService;
    private final Clock clock;

    public ContatoService(
            ContatoRepository contatoRepository,
            ClienteRepository clienteRepository,
            UsuarioSupportService usuarioSupportService,
            Clock clock
    ) {
        this.contatoRepository = contatoRepository;
        this.clienteRepository = clienteRepository;
        this.usuarioSupportService = usuarioSupportService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ContatoResponse> listarPorMes(Long usuarioId, String mesParam, StatusContato status) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        YearMonth ym = resolverYearMonth(mesParam, zone);

        Instant inicioMes = ym.atDay(1).atStartOfDay(zone).toInstant();
        Instant inicioProximoMes = ym.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

        List<Contato> contatos = (status == null)
                ? contatoRepository.listarPorPeriodo(usuarioId, inicioMes, inicioProximoMes)
                : contatoRepository.listarPorPeriodoEStatus(usuarioId, inicioMes, inicioProximoMes, status);

        return contatos.stream().map(c -> paraResponse(c, zone)).toList();
    }

    @Transactional(readOnly = true)
    public ResumoContatosResponse obterResumoMensal(Long usuarioId, String mesParam) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        YearMonth ym = resolverYearMonth(mesParam, zone);

        Instant inicioMes = ym.atDay(1).atStartOfDay(zone).toInstant();
        Instant inicioProximoMes = ym.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

        long pendentes = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                usuarioId, StatusContato.PENDENTE, inicioMes, inicioProximoMes
        );
        long concluidos = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                usuarioId, StatusContato.CONCLUIDO, inicioMes, inicioProximoMes
        );
        long malSucedidos = contatoRepository.countByUsuarioIdAndStatusAndDataContatoGreaterThanEqualAndDataContatoLessThan(
                usuarioId, StatusContato.MAL_SUCEDIDO, inicioMes, inicioProximoMes
        );

        long total = pendentes + concluidos + malSucedidos;
        long decididos = concluidos + malSucedidos;
        double taxaSucesso = decididos == 0
                ? 0.0
                : Math.round((concluidos * 1000.0) / decididos) / 10.0;

        YearMonth mesAtualReal = YearMonth.from(Instant.now(clock).atZone(zone));
        Instant inicioMesAtualReal = mesAtualReal.atDay(1).atStartOfDay(zone).toInstant();
        long pendentesAntigos = contatoRepository.countByUsuarioIdAndStatusAndDataContatoBefore(
                usuarioId, StatusContato.PENDENTE, inicioMesAtualReal
        );

        return new ResumoContatosResponse(
                ym.toString(),
                total,
                pendentes,
                concluidos,
                malSucedidos,
                taxaSucesso,
                pendentesAntigos
        );
    }

    @Transactional(readOnly = true)
    public List<ContatoResponse> listarPendentesAntigos(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        YearMonth mesAtual = YearMonth.from(Instant.now(clock).atZone(zone));
        Instant inicioMesAtual = mesAtual.atDay(1).atStartOfDay(zone).toInstant();

        return contatoRepository.listarPendentesAntigos(usuarioId, inicioMesAtual)
                .stream()
                .map(c -> paraResponse(c, zone))
                .toList();
    }

    @Transactional
    public ContatoResponse criar(Long usuarioId, ContatoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Contato contato = new Contato();
        contato.setUsuario(usuario);
        preencherDados(contato, usuarioId, request, zone, agora);

        return paraResponse(contatoRepository.save(contato), zone);
    }

    @Transactional
    public ContatoResponse atualizar(Long usuarioId, Long contatoId, ContatoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Contato contato = buscarObrigatorio(usuarioId, contatoId);
        preencherDados(contato, usuarioId, request, zone, agora);

        return paraResponse(contatoRepository.save(contato), zone);
    }

    @Transactional
    public ContatoResponse alterarStatus(Long usuarioId, Long contatoId, AtualizarStatusContatoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Contato contato = buscarObrigatorio(usuarioId, contatoId);
        aplicarStatus(contato, request.status(), request.motivoInsucesso(), agora);

        return paraResponse(contatoRepository.save(contato), zone);
    }

    public Contato buscarObrigatorio(Long usuarioId, Long contatoId) {
        return contatoRepository.findDetailedByIdAndUsuarioId(contatoId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Contato não encontrado."));
    }

    public YearMonth resolverYearMonth(String mesParam, ZoneId zone) {
        if (mesParam == null || mesParam.isBlank()) {
            return YearMonth.from(Instant.now(clock).atZone(zone));
        }
        try {
            return YearMonth.parse(mesParam.trim());
        } catch (DateTimeParseException ex) {
            throw new RegraNegocioException("Mês inválido. Use o formato AAAA-MM (ex: 2026-11).");
        }
    }

    private void preencherDados(Contato contato, Long usuarioId, ContatoRequest request, ZoneId zone, Instant agora) {
        if (request.clienteId() != null) {
            Cliente cliente = clienteRepository.findByIdAndUsuarioId(request.clienteId(), usuarioId)
                    .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado."));
            contato.setCliente(cliente);
        } else {
            contato.setCliente(null);
        }

        contato.setNome(request.nome().trim());
        contato.setTelefone(request.telefone().trim());
        contato.setCanal(request.canal());
        contato.setAssunto(request.assunto().trim());
        contato.setObservacoes(limparOpcional(request.observacoes()));

        Instant dataContato;
        if (request.dataContatoInstant() != null) {
            dataContato = request.dataContatoInstant();
        } else if (request.dataContato() != null) {
            dataContato = request.dataContato().atTime(12, 0).atZone(zone).toInstant();
        } else if (contato.getDataContato() == null) {
            dataContato = agora;
        } else {
            dataContato = contato.getDataContato();
        }
        contato.setDataContato(dataContato);

        StatusContato novoStatus = request.status() != null ? request.status() : StatusContato.PENDENTE;
        aplicarStatus(contato, novoStatus, request.motivoInsucesso(), agora);
    }

    private void aplicarStatus(Contato contato, StatusContato status, String motivoInsucesso, Instant agora) {
        contato.setStatus(status);
        if (status == StatusContato.PENDENTE) {
            contato.setResolvidoEm(null);
            contato.setMotivoInsucesso(null);
        } else if (status == StatusContato.CONCLUIDO) {
            if (contato.getResolvidoEm() == null) {
                contato.setResolvidoEm(agora);
            }
            contato.setMotivoInsucesso(null);
        } else if (status == StatusContato.MAL_SUCEDIDO) {
            if (contato.getResolvidoEm() == null) {
                contato.setResolvidoEm(agora);
            }
            contato.setMotivoInsucesso(limparOpcional(motivoInsucesso));
        }
    }

    private String limparOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private ContatoResponse paraResponse(Contato c, ZoneId zone) {
        ZonedDateTime zoned = c.getDataContato().atZone(zone);
        return new ContatoResponse(
                c.getId(),
                c.getCliente() != null ? c.getCliente().getId() : null,
                c.getNome(),
                c.getTelefone(),
                c.getCanal(),
                c.getAssunto(),
                c.getObservacoes(),
                c.getStatus(),
                c.getMotivoInsucesso(),
                c.getDataContato(),
                zoned.toLocalDate(),
                zoned.format(AgendamentoMapper.DD_MM),
                c.getResolvidoEm()
        );
    }
}
