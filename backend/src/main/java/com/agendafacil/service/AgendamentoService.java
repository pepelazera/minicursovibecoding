package com.agendafacil.service;

import com.agendafacil.domain.entity.Agendamento;
import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Servico;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.dto.agendamento.*;
import com.agendafacil.dto.comum.PaginaResponse;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.exception.RegraNegocioException;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ClienteRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
public class AgendamentoService {

    private static final Instant LIMITE_MIN = Instant.parse("1970-01-01T00:00:00Z");
    private static final Instant LIMITE_MAX = Instant.parse("2999-12-31T23:59:59Z");

    private final AgendamentoRepository agendamentoRepository;
    private final ClienteRepository clienteRepository;
    private final ClienteService clienteService;
    private final ServicoService servicoService;
    private final UsuarioSupportService usuarioSupportService;
    private final Clock clock;

    public AgendamentoService(
            AgendamentoRepository agendamentoRepository,
            ClienteRepository clienteRepository,
            ClienteService clienteService,
            ServicoService servicoService,
            UsuarioSupportService usuarioSupportService,
            Clock clock
    ) {
        this.agendamentoRepository = agendamentoRepository;
        this.clienteRepository = clienteRepository;
        this.clienteService = clienteService;
        this.servicoService = servicoService;
        this.usuarioSupportService = usuarioSupportService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public SemanaAgendaResponse obterSemanaAtual(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        LocalDate hojeLocal = agora.atZone(zone).toLocalDate();
        LocalDate segundaAtual = hojeLocal.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate domingoAtual = segundaAtual.plusDays(6);

        Instant inicioSemana = segundaAtual.atStartOfDay(zone).toInstant();
        Instant inicioProximaSemana = segundaAtual.plusWeeks(1).atStartOfDay(zone).toInstant();

        List<Agendamento> agendamentos = agendamentoRepository.findByPeriodoEStatus(
                usuarioId, StatusAgendamento.AGENDADO, inicioSemana, inicioProximaSemana
        );

        Map<LocalDate, List<AgendamentoResponse>> porDia = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            porDia.put(segundaAtual.plusDays(i), new ArrayList<>());
        }

        for (Agendamento a : agendamentos) {
            LocalDate diaLocal = a.getInicio().atZone(zone).toLocalDate();
            List<AgendamentoResponse> lista = porDia.get(diaLocal);
            if (lista != null) {
                lista.add(AgendamentoMapper.paraResponse(a, zone, agora, false));
            }
        }

        List<DiaSemanaAgendaResponse> dias = new ArrayList<>(7);
        for (Map.Entry<LocalDate, List<AgendamentoResponse>> entry : porDia.entrySet()) {
            LocalDate dia = entry.getKey();
            dias.add(new DiaSemanaAgendaResponse(
                    dia,
                    nomeDiaSemana(dia.getDayOfWeek()),
                    nomeCurtoDiaSemana(dia.getDayOfWeek()),
                    dia.format(AgendamentoMapper.DD_MM),
                    dia.equals(hojeLocal),
                    entry.getValue()
            ));
        }

        String rotuloSemana = segundaAtual.format(AgendamentoMapper.DD_MM) + " a " + domingoAtual.format(AgendamentoMapper.DD_MM);
        return new SemanaAgendaResponse(segundaAtual, domingoAtual, rotuloSemana, zone.getId(), dias);
    }

    @Transactional(readOnly = true)
    public List<GrupoFilaSemanaResponse> obterFilaEspera(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        LocalDate hojeLocal = agora.atZone(zone).toLocalDate();
        LocalDate segundaAtual = hojeLocal.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        Instant inicioProximaSemana = segundaAtual.plusWeeks(1).atStartOfDay(zone).toInstant();

        List<Agendamento> fila = agendamentoRepository.findAPartirDeEStatus(
                usuarioId, StatusAgendamento.AGENDADO, inicioProximaSemana
        );

        Map<LocalDate, List<AgendamentoResponse>> grupos = new LinkedHashMap<>();
        for (Agendamento a : fila) {
            LocalDate dataLocal = a.getInicio().atZone(zone).toLocalDate();
            LocalDate segundaDaSemana = dataLocal.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            grupos.computeIfAbsent(segundaDaSemana, k -> new ArrayList<>())
                    .add(AgendamentoMapper.paraResponse(a, zone, agora, false));
        }

        List<GrupoFilaSemanaResponse> resultado = new ArrayList<>();
        for (Map.Entry<LocalDate, List<AgendamentoResponse>> entry : grupos.entrySet()) {
            LocalDate inicioSem = entry.getKey();
            LocalDate fimSem = inicioSem.plusDays(6);
            String rotulo = "Semana de " + inicioSem.format(AgendamentoMapper.DD_MM)
                    + " a " + fimSem.format(AgendamentoMapper.DD_MM);
            resultado.add(new GrupoFilaSemanaResponse(inicioSem, fimSem, rotulo, entry.getValue()));
        }
        return resultado;
    }

    @Transactional(readOnly = true)
    public List<AgendamentoResponse> listarSemBaixa(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);
        Instant inicioSemanaAtual = inicioSemanaAtualInstant(agora, zone);

        return agendamentoRepository.findSemBaixa(usuarioId, inicioSemanaAtual)
                .stream()
                .map(a -> AgendamentoMapper.paraResponse(a, zone, agora, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public PaginaResponse<AgendamentoResponse> buscarHistorico(
            Long usuarioId,
            StatusAgendamento status,
            LocalDate de,
            LocalDate ate,
            String busca,
            int page,
            int size
    ) {
        if (status == null || status == StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException("O histórico aceita apenas os status CONCLUIDO ou DESMARCADO.");
        }

        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Instant deInstant = (de != null) ? de.atStartOfDay(zone).toInstant() : LIMITE_MIN;
        Instant ateInstant = (ate != null) ? ate.plusDays(1).atStartOfDay(zone).toInstant() : LIMITE_MAX;
        String buscaPattern = (busca == null || busca.isBlank())
                ? "%"
                : "%" + busca.trim().toLowerCase() + "%";

        int paginaSegura = Math.max(0, page);
        int tamanhoSeguro = Math.min(50, Math.max(1, size));

        Page<Agendamento> resultado = agendamentoRepository.buscarHistorico(
                usuarioId, status, deInstant, ateInstant, buscaPattern, PageRequest.of(paginaSegura, tamanhoSeguro)
        );

        List<AgendamentoResponse> itens = resultado.getContent()
                .stream()
                .map(a -> AgendamentoMapper.paraResponse(a, zone, agora, false))
                .toList();

        return new PaginaResponse<>(
                itens,
                resultado.getNumber(),
                resultado.getSize(),
                resultado.getTotalElements(),
                resultado.getTotalPages(),
                resultado.isLast()
        );
    }

    @Transactional(readOnly = true)
    public List<AgendamentoResponse> verificarConflitos(
            Long usuarioId,
            Instant inicio,
            LocalDate data,
            LocalTime horario,
            Integer duracaoMinutos,
            Long ignorarId
    ) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Instant inicioResolvido = resolverInicio(inicio, data, horario, zone);
        int duracao = (duracaoMinutos != null && duracaoMinutos > 0) ? duracaoMinutos : 30;
        Instant fimResolvido = inicioResolvido.plus(duracao, ChronoUnit.MINUTES);

        return agendamentoRepository.buscarConflitos(
                        usuarioId,
                        inicioResolvido,
                        fimResolvido,
                        ignorarId != null ? ignorarId : -1L
                )
                .stream()
                .map(a -> AgendamentoMapper.paraResponse(a, zone, agora, true))
                .toList();
    }

    @Transactional
    public AgendamentoResponse criar(Long usuarioId, AgendamentoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Cliente cliente = resolverOuCriarCliente(usuario, request);
        Servico servico = servicoService.buscarObrigatorio(usuarioId, request.servicoId());

        Instant inicio = resolverInicio(request.inicio(), request.data(), request.horario(), zone);
        int duracao = (request.duracaoMinutos() != null && request.duracaoMinutos() >= 5)
                ? request.duracaoMinutos()
                : servico.getDuracaoMinutos();
        Instant fim = inicio.plus(duracao, ChronoUnit.MINUTES);

        boolean temConflito = !agendamentoRepository.buscarConflitos(usuarioId, inicio, fim, -1L).isEmpty();

        Agendamento agendamento = new Agendamento();
        agendamento.setUsuario(usuario);
        agendamento.setCliente(cliente);
        agendamento.setServico(servico);
        agendamento.setInicio(inicio);
        agendamento.setFim(fim);
        agendamento.setStatus(StatusAgendamento.AGENDADO);
        agendamento.setObservacoes(limparOpcional(request.observacoes()));

        Agendamento salvo = agendamentoRepository.save(agendamento);
        return AgendamentoMapper.paraResponse(salvo, zone, agora, temConflito);
    }

    @Transactional
    public AgendamentoResponse atualizar(Long usuarioId, Long agendamentoId, AgendamentoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Agendamento agendamento = buscarObrigatorio(usuarioId, agendamentoId);
        Cliente cliente = resolverOuCriarCliente(usuario, request);
        Servico servico = servicoService.buscarObrigatorio(usuarioId, request.servicoId());

        Instant inicio = resolverInicio(request.inicio(), request.data(), request.horario(), zone);
        int duracao = (request.duracaoMinutos() != null && request.duracaoMinutos() >= 5)
                ? request.duracaoMinutos()
                : servico.getDuracaoMinutos();
        Instant fim = inicio.plus(duracao, ChronoUnit.MINUTES);

        boolean temConflito = agendamento.getStatus() == StatusAgendamento.AGENDADO
                && !agendamentoRepository.buscarConflitos(usuarioId, inicio, fim, agendamentoId).isEmpty();

        agendamento.setCliente(cliente);
        agendamento.setServico(servico);
        agendamento.setInicio(inicio);
        agendamento.setFim(fim);
        agendamento.setObservacoes(limparOpcional(request.observacoes()));

        Agendamento salvo = agendamentoRepository.save(agendamento);
        return AgendamentoMapper.paraResponse(salvo, zone, agora, temConflito);
    }

    @Transactional
    public AgendamentoResponse concluir(Long usuarioId, Long agendamentoId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Agendamento agendamento = buscarObrigatorio(usuarioId, agendamentoId);
        if (agendamento.getStatus() != StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException("Só é possível concluir um agendamento com status AGENDADO.");
        }

        agendamento.setStatus(StatusAgendamento.CONCLUIDO);
        agendamento.setConcluidoEm(agora);
        agendamento.setDesmarcadoEm(null);
        agendamento.setMotivoCancelamento(null);

        return AgendamentoMapper.paraResponse(agendamentoRepository.save(agendamento), zone, agora, false);
    }

    @Transactional
    public AgendamentoResponse desmarcar(Long usuarioId, Long agendamentoId, DesmarcarRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Agendamento agendamento = buscarObrigatorio(usuarioId, agendamentoId);
        if (agendamento.getStatus() != StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException("Só é possível desmarcar um agendamento com status AGENDADO.");
        }

        agendamento.setStatus(StatusAgendamento.DESMARCADO);
        agendamento.setDesmarcadoEm(agora);
        agendamento.setMotivoCancelamento(request != null ? limparOpcional(request.motivoCancelamento()) : null);
        agendamento.setConcluidoEm(null);

        return AgendamentoMapper.paraResponse(agendamentoRepository.save(agendamento), zone, agora, false);
    }

    @Transactional
    public AgendamentoResponse reagendar(Long usuarioId, Long agendamentoId, ReagendarRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Agendamento agendamento = buscarObrigatorio(usuarioId, agendamentoId);
        if (agendamento.getStatus() != StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException("Só é possível reagendar um agendamento ativo (AGENDADO).");
        }

        Instant novoInicio = resolverInicio(request.inicio(), request.data(), request.horario(), zone);
        int duracaoAtual = (int) Duration.between(agendamento.getInicio(), agendamento.getFim()).toMinutes();
        int duracao = (request.duracaoMinutos() != null && request.duracaoMinutos() >= 5)
                ? request.duracaoMinutos()
                : duracaoAtual;
        Instant novoFim = novoInicio.plus(duracao, ChronoUnit.MINUTES);

        boolean temConflito = !agendamentoRepository.buscarConflitos(usuarioId, novoInicio, novoFim, agendamentoId).isEmpty();

        agendamento.setInicio(novoInicio);
        agendamento.setFim(novoFim);
        agendamento.setStatus(StatusAgendamento.AGENDADO);

        return AgendamentoMapper.paraResponse(agendamentoRepository.save(agendamento), zone, agora, temConflito);
    }

    @Transactional
    public AgendamentoResponse reabrir(Long usuarioId, Long agendamentoId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        ZoneId zone = usuarioSupportService.resolverZoneId(usuario);
        Instant agora = Instant.now(clock);

        Agendamento agendamento = buscarObrigatorio(usuarioId, agendamentoId);
        if (agendamento.getStatus() == StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException("O agendamento já está com status AGENDADO.");
        }

        agendamento.setStatus(StatusAgendamento.AGENDADO);
        agendamento.setConcluidoEm(null);
        agendamento.setDesmarcadoEm(null);
        agendamento.setMotivoCancelamento(null);

        boolean temConflito = !agendamentoRepository.buscarConflitos(
                usuarioId, agendamento.getInicio(), agendamento.getFim(), agendamentoId
        ).isEmpty();

        return AgendamentoMapper.paraResponse(agendamentoRepository.save(agendamento), zone, agora, temConflito);
    }

    public Agendamento buscarObrigatorio(Long usuarioId, Long agendamentoId) {
        return agendamentoRepository.findDetailedByIdAndUsuarioId(agendamentoId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Agendamento não encontrado."));
    }

    public Instant inicioSemanaAtualInstant(Instant referencia, ZoneId zone) {
        LocalDate hoje = referencia.atZone(zone).toLocalDate();
        LocalDate segunda = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        return segunda.atStartOfDay(zone).toInstant();
    }

    private Cliente resolverOuCriarCliente(Usuario usuario, AgendamentoRequest request) {
        if (request.clienteId() != null) {
            return clienteService.buscarObrigatorio(usuario.getId(), request.clienteId());
        }
        if (request.novoCliente() != null) {
            Cliente novo = new Cliente();
            novo.setUsuario(usuario);
            novo.setNome(request.novoCliente().nome().trim());
            novo.setTelefone(request.novoCliente().telefone().trim());
            novo.setAtivo(true);
            return clienteRepository.save(novo);
        }
        throw new RegraNegocioException("Selecione um cliente existente ou informe nome e telefone para cadastrar na hora.");
    }

    private Instant resolverInicio(Instant inicio, LocalDate data, LocalTime horario, ZoneId zone) {
        if (inicio != null) {
            return inicio;
        }
        if (data != null && horario != null) {
            return ZonedDateTime.of(data, horario, zone).toInstant();
        }
        throw new RegraNegocioException("Informe a data e o horário do agendamento.");
    }

    private String limparOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private String nomeDiaSemana(DayOfWeek dayOfWeek) {
        return switch (dayOfWeek) {
            case MONDAY -> "Segunda-feira";
            case TUESDAY -> "Terça-feira";
            case WEDNESDAY -> "Quarta-feira";
            case THURSDAY -> "Quinta-feira";
            case FRIDAY -> "Sexta-feira";
            case SATURDAY -> "Sábado";
            case SUNDAY -> "Domingo";
        };
    }

    private String nomeCurtoDiaSemana(DayOfWeek dayOfWeek) {
        return switch (dayOfWeek) {
            case MONDAY -> "Seg";
            case TUESDAY -> "Ter";
            case WEDNESDAY -> "Qua";
            case THURSDAY -> "Qui";
            case FRIDAY -> "Sex";
            case SATURDAY -> "Sáb";
            case SUNDAY -> "Dom";
        };
    }
}
