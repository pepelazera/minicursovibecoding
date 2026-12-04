package com.agendafacil.seed;

import com.agendafacil.domain.entity.*;
import com.agendafacil.domain.enums.CanalContato;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.repository.*;
import com.agendafacil.util.TelefoneUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Component
@Profile("dev")
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    public static final String DEMO_EMAIL = "demo@agendafacil.com";

    private final UsuarioRepository usuarioRepository;
    private final ClienteRepository clienteRepository;
    private final ServicoRepository servicoRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final ContatoRepository contatoRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public DemoDataSeeder(
            UsuarioRepository usuarioRepository,
            ClienteRepository clienteRepository,
            ServicoRepository servicoRepository,
            AgendamentoRepository agendamentoRepository,
            ContatoRepository contatoRepository,
            PasswordEncoder passwordEncoder,
            Clock clock
    ) {
        this.usuarioRepository = usuarioRepository;
        this.clienteRepository = clienteRepository;
        this.servicoRepository = servicoRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.contatoRepository = contatoRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (usuarioRepository.existsByEmailIgnoreCase(DEMO_EMAIL)) {
            log.info("Usuário demo ({}) já existe. Seed ignorado.", DEMO_EMAIL);
            return;
        }

        log.info("Populando banco de dados com seed de demonstração (Barbearia Navalha de Ouro)...");
        ZoneId zone = ZoneId.of("America/Sao_Paulo");

        Usuario demo = new Usuario();
        demo.setNome("Carlos Eduardo Silva");
        demo.setEmail(DEMO_EMAIL);
        demo.setSenhaHash(passwordEncoder.encode("demo123"));
        demo.setNomeNegocio("Barbearia Navalha de Ouro");
        demo.setFusoHorario("America/Sao_Paulo");
        demo.setRotuloCliente(RotuloCliente.CLIENTE);
        demo = usuarioRepository.save(demo);

        // 3 Serviços
        Servico corte = criarServico(demo, "Corte Degradê", 45, new BigDecimal("55.00"));
        Servico barba = criarServico(demo, "Barba Completa com Toalha Quente", 30, new BigDecimal("40.00"));
        Servico combo = criarServico(demo, "Combo Corte + Barba", 75, new BigDecimal("85.00"));

        // 10 Clientes
        List<Cliente> clientes = List.of(
                criarCliente(demo, "Rafael Mendonça", "(11) 99812-3401", "rafael.mendonca@email.com", "Prefere degradê navalhado baixo"),
                criarCliente(demo, "Lucas Ferreira", "(11) 99723-4502", "lucas.ferreira@email.com", "Alergia a pós-barba com álcool"),
                criarCliente(demo, "Bruno Oliveira", "(11) 99634-5603", "bruno.oliveira@email.com", "Cliente fiel quinzenal"),
                criarCliente(demo, "Thiago Almeida", "(11) 99545-6704", "thiago.almeida@email.com", "Gosta de atendimento rápido no horário de almoço"),
                criarCliente(demo, "Gabriel Costa", "(11) 99456-7805", "gabriel.costa@email.com", null),
                criarCliente(demo, "Matheus Ribeiro", "(11) 99367-8906", "matheus.ribeiro@email.com", "Sempre pede sobrancelha na navalha"),
                criarCliente(demo, "André Santos", "(11) 99278-9007", "andre.santos@email.com", "Costuma agendar aos sábados"),
                criarCliente(demo, "Felipe Carvalho", "(11) 99189-0108", "felipe.carvalho@email.com", null),
                criarCliente(demo, "Diego Martins", "(11) 99090-1209", "diego.martins@email.com", "Barba lenhador modelada"),
                criarCliente(demo, "Gustavo Pereira", "(11) 98901-2310", "gustavo.pereira@email.com", "Indicado pelo Rafael")
        );

        ZonedDateTime agoraZoned = Instant.now(clock).atZone(zone);
        LocalDate hoje = agoraZoned.toLocalDate();
        LocalDate segundaAtual = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));

        // 2 Agendamentos SEM BAIXA (semanas anteriores, ainda AGENDADO)
        criarAgendamento(demo, clientes.get(0), corte, segundaAtual.minusDays(4), LocalTime.of(16, 0), StatusAgendamento.AGENDADO, "Esqueceu de confirmar pagamento PIX", null);
        criarAgendamento(demo, clientes.get(1), combo, segundaAtual.minusDays(2), LocalTime.of(11, 0), StatusAgendamento.AGENDADO, "Atendimento de sábado passado", null);

        // Agendamentos de HOJE (1 já passado -> aguardando baixa, e 2 futuros/próximos)
        LocalTime horarioPassadoHoje = agoraZoned.getHour() >= 10
                ? LocalTime.of(9, 0)
                : LocalTime.of(0, 5);
        criarAgendamento(demo, clientes.get(2), corte, hoje, horarioPassadoHoje, StatusAgendamento.AGENDADO, "Degradê americano", null);
        criarAgendamento(demo, clientes.get(3), barba, hoje, LocalTime.of(17, 30), StatusAgendamento.AGENDADO, "Aparar bigode e alinhar", null);
        criarAgendamento(demo, clientes.get(4), combo, hoje, LocalTime.of(19, 0), StatusAgendamento.AGENDADO, "Preparação para casamento", null);

        // Demais agendamentos espalhados pela SEMANA ATUAL
        for (int offset = 0; offset < 7; offset++) {
            LocalDate dia = segundaAtual.plusDays(offset);
            if (dia.equals(hoje)) {
                continue;
            }
            if (offset % 2 == 1) {
                criarAgendamento(demo, clientes.get((offset + 3) % 10), corte, dia, LocalTime.of(10, 0), StatusAgendamento.AGENDADO, null, null);
                criarAgendamento(demo, clientes.get((offset + 5) % 10), combo, dia, LocalTime.of(15, 0), StatusAgendamento.AGENDADO, "Cliente pediu encaixe", null);
            } else {
                criarAgendamento(demo, clientes.get((offset + 6) % 10), barba, dia, LocalTime.of(14, 0), StatusAgendamento.AGENDADO, null, null);
            }
        }

        // FILA DE ESPERA: 3 semanas seguintes
        LocalDate proxSeg1 = segundaAtual.plusWeeks(1);
        criarAgendamento(demo, clientes.get(0), combo, proxSeg1.plusDays(1), LocalTime.of(10, 0), StatusAgendamento.AGENDADO, "Manutenção quinzenal", null);
        criarAgendamento(demo, clientes.get(5), corte, proxSeg1.plusDays(3), LocalTime.of(14, 30), StatusAgendamento.AGENDADO, null, null);
        criarAgendamento(demo, clientes.get(6), combo, proxSeg1.plusDays(5), LocalTime.of(11, 0), StatusAgendamento.AGENDADO, "Sábado de manhã", null);

        LocalDate proxSeg2 = segundaAtual.plusWeeks(2);
        criarAgendamento(demo, clientes.get(2), corte, proxSeg2, LocalTime.of(16, 0), StatusAgendamento.AGENDADO, null, null);
        criarAgendamento(demo, clientes.get(7), barba, proxSeg2.plusDays(2), LocalTime.of(18, 0), StatusAgendamento.AGENDADO, null, null);
        criarAgendamento(demo, clientes.get(8), combo, proxSeg2.plusDays(4), LocalTime.of(15, 30), StatusAgendamento.AGENDADO, "Barba + hidratação", null);

        LocalDate proxSeg3 = segundaAtual.plusWeeks(3);
        criarAgendamento(demo, clientes.get(9), corte, proxSeg3.plusDays(1), LocalTime.of(13, 0), StatusAgendamento.AGENDADO, null, null);
        criarAgendamento(demo, clientes.get(3), combo, proxSeg3.plusDays(4), LocalTime.of(17, 0), StatusAgendamento.AGENDADO, "Confraternização da empresa", null);

        // HISTÓRICO: Concluídos e Desmarcados nas semanas passadas
        criarAgendamento(demo, clientes.get(0), corte, segundaAtual.minusDays(14), LocalTime.of(10, 0), StatusAgendamento.CONCLUIDO, null, null);
        criarAgendamento(demo, clientes.get(2), combo, segundaAtual.minusDays(12), LocalTime.of(15, 0), StatusAgendamento.CONCLUIDO, "Excelente atendimento", null);
        criarAgendamento(demo, clientes.get(4), barba, segundaAtual.minusDays(10), LocalTime.of(18, 0), StatusAgendamento.CONCLUIDO, null, null);
        criarAgendamento(demo, clientes.get(6), combo, segundaAtual.minusDays(8), LocalTime.of(9, 30), StatusAgendamento.CONCLUIDO, null, null);
        criarAgendamento(demo, clientes.get(8), corte, segundaAtual.minusDays(6), LocalTime.of(14, 0), StatusAgendamento.CONCLUIDO, null, null);
        criarAgendamento(demo, clientes.get(9), corte, segundaAtual.minusDays(3), LocalTime.of(17, 0), StatusAgendamento.CONCLUIDO, null, null);

        criarAgendamento(demo, clientes.get(1), corte, segundaAtual.minusDays(13), LocalTime.of(11, 0), StatusAgendamento.DESMARCADO, null, "Imprevisto no trabalho");
        criarAgendamento(demo, clientes.get(5), combo, segundaAtual.minusDays(9), LocalTime.of(16, 0), StatusAgendamento.DESMARCADO, null, "Ficou gripado e pediu para remarcar");
        criarAgendamento(demo, clientes.get(7), barba, segundaAtual.minusDays(5), LocalTime.of(19, 0), StatusAgendamento.DESMARCADO, null, null);

        // CONTATOS: 20 contatos entre o mês atual e o mês anterior com os 3 status
        YearMonth mesAtual = YearMonth.from(hoje);
        YearMonth mesAnterior = mesAtual.minusMonths(1);
        int maxDiaAtual = Math.max(1, hoje.getDayOfMonth());

        // 12 contatos no mês atual (4 PENDENTE, 5 CONCLUIDO, 3 MAL_SUCEDIDO)
        criarContato(demo, null, "Henrique Lopes", "(11) 98811-1001", CanalContato.WHATSAPP, "Orçamento Dia do Noivo (4 pessoas)", "Quer pacote para sábado à tarde", StatusContato.PENDENTE, null, dataSegura(mesAtual, Math.min(maxDiaAtual, 28)), zone);
        criarContato(demo, clientes.get(3), clientes.get(3).getNome(), clientes.get(3).getTelefone(), CanalContato.WHATSAPP, "Encaixe para sexta-feira 18h", "Aguardando confirmação da agenda", StatusContato.PENDENTE, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 1)), zone);
        criarContato(demo, null, "Rodrigo Nascimento", "(11) 98822-1002", CanalContato.INSTAGRAM, "Dúvida sobre progressiva masculina", "Respondi valores por DM", StatusContato.PENDENTE, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 2)), zone);
        criarContato(demo, null, "Marcelo Tavares", "(11) 98833-1003", CanalContato.LIGACAO, "Horário para corte infantil + pai", null, StatusContato.PENDENTE, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 4)), zone);

        criarContato(demo, clientes.get(0), clientes.get(0).getNome(), clientes.get(0).getTelefone(), CanalContato.WHATSAPP, "Retorno corte quinzenal", "Confirmou horário", StatusContato.CONCLUIDO, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 3)), zone);
        criarContato(demo, null, "Vitor Hugo Rocha", "(11) 98844-1004", CanalContato.INSTAGRAM, "Primeira visita - Combo Corte + Barba", "Veio pelo anúncio do Instagram, quer agendar essa semana", StatusContato.CONCLUIDO, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 5)), zone);
        criarContato(demo, clientes.get(4), clientes.get(4).getNome(), clientes.get(4).getTelefone(), CanalContato.WHATSAPP, "Combo para evento de família", "Fechado", StatusContato.CONCLUIDO, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 7)), zone);
        criarContato(demo, null, "Eduardo Campos", "(11) 98855-1005", CanalContato.PRESENCIAL, "Passou na frente e pediu cartão/horário", "Gostou do ambiente", StatusContato.CONCLUIDO, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 9)), zone);
        criarContato(demo, clientes.get(9), clientes.get(9).getNome(), clientes.get(9).getTelefone(), CanalContato.WHATSAPP, "Indicação do Rafael", "Primeiro corte agendado", StatusContato.CONCLUIDO, null, dataSegura(mesAtual, Math.max(1, maxDiaAtual - 12)), zone);

        criarContato(demo, null, "Leandro Batista", "(11) 98866-1006", CanalContato.WHATSAPP, "Queria atendimento domingo às 20h", null, StatusContato.MAL_SUCEDIDO, "Não atendemos aos domingos à noite", dataSegura(mesAtual, Math.max(1, maxDiaAtual - 6)), zone);
        criarContato(demo, null, "Caio Moreira", "(11) 98877-1007", CanalContato.INSTAGRAM, "Pediu desconto em pacote mensal", null, StatusContato.MAL_SUCEDIDO, "Achou fora do orçamento no momento", dataSegura(mesAtual, Math.max(1, maxDiaAtual - 10)), zone);
        criarContato(demo, null, "Fábio Neves", "(11) 98888-1008", CanalContato.LIGACAO, "Procurava descoloração platinada", null, StatusContato.MAL_SUCEDIDO, "Serviço não oferecido atualmente", dataSegura(mesAtual, Math.max(1, maxDiaAtual - 15)), zone);

        // 8 contatos no mês anterior (2 PENDENTE antigos -> gera aviso!, 4 CONCLUIDO, 2 MAL_SUCEDIDO)
        criarContato(demo, null, "Alexandre Pires", "(11) 98711-2001", CanalContato.WHATSAPP, "Pacote corporativo para equipe de vendas", "Pediu retorno no início do mês", StatusContato.PENDENTE, null, dataSegura(mesAnterior, 24), zone);
        criarContato(demo, null, "Renato Augusto", "(11) 98722-2002", CanalContato.EMAIL, "Parceria para evento de formatura", "Ficou de confirmar número de formandos", StatusContato.PENDENTE, null, dataSegura(mesAnterior, 18), zone);

        criarContato(demo, clientes.get(2), clientes.get(2).getNome(), clientes.get(2).getTelefone(), CanalContato.WHATSAPP, "Agendamento quinzenal outubro", null, StatusContato.CONCLUIDO, null, dataSegura(mesAnterior, 22), zone);
        criarContato(demo, clientes.get(5), clientes.get(5).getNome(), clientes.get(5).getTelefone(), CanalContato.WHATSAPP, "Corte + sobrancelha", null, StatusContato.CONCLUIDO, null, dataSegura(mesAnterior, 16), zone);
        criarContato(demo, clientes.get(6), clientes.get(6).getNome(), clientes.get(6).getTelefone(), CanalContato.INSTAGRAM, "Horário de sábado", null, StatusContato.CONCLUIDO, null, dataSegura(mesAnterior, 11), zone);
        criarContato(demo, clientes.get(8), clientes.get(8).getNome(), clientes.get(8).getTelefone(), CanalContato.PRESENCIAL, "Retorno barba modelada", null, StatusContato.CONCLUIDO, null, dataSegura(mesAnterior, 5), zone);

        criarContato(demo, null, "Otávio Mesquita", "(11) 98733-2003", CanalContato.WHATSAPP, "Atendimento em domicílio", null, StatusContato.MAL_SUCEDIDO, "Atendemos apenas na barbearia", dataSegura(mesAnterior, 19), zone);
        criarContato(demo, null, "Samuel Rosa", "(11) 98744-2004", CanalContato.INSTAGRAM, "Orçamento corte + pigmentação", null, StatusContato.MAL_SUCEDIDO, "Parou de responder após 3 tentativas", dataSegura(mesAnterior, 8), zone);

        log.info("Seed de demonstração concluído com sucesso! Login: {} / demo123", DEMO_EMAIL);
    }

    private Servico criarServico(Usuario u, String nome, int duracao, BigDecimal preco) {
        Servico s = new Servico();
        s.setUsuario(u);
        s.setNome(nome);
        s.setDuracaoMinutos(duracao);
        s.setPreco(preco);
        s.setAtivo(true);
        return servicoRepository.save(s);
    }

    private Cliente criarCliente(Usuario u, String nome, String telefone, String email, String obs) {
        Cliente c = new Cliente();
        c.setUsuario(u);
        c.setNome(nome);
        c.setTelefone(TelefoneUtils.normalizarObrigatorio(telefone));
        c.setEmail(email);
        c.setObservacoes(obs);
        c.setAtivo(true);
        return clienteRepository.save(c);
    }

    private void criarAgendamento(
            Usuario u,
            Cliente c,
            Servico s,
            LocalDate data,
            LocalTime hora,
            StatusAgendamento status,
            String obs,
            String motivoCancelamento
    ) {
        ZoneId zone = ZoneId.of(u.getFusoHorario());
        Instant inicio = ZonedDateTime.of(data, hora, zone).toInstant();
        Instant fim = inicio.plus(s.getDuracaoMinutos(), ChronoUnit.MINUTES);

        Agendamento a = new Agendamento();
        a.setUsuario(u);
        a.setCliente(c);
        a.setServico(s);
        a.setInicio(inicio);
        a.setFim(fim);
        a.setStatus(status);
        a.setObservacoes(obs);
        if (status == StatusAgendamento.CONCLUIDO) {
            a.setConcluidoEm(fim);
        } else if (status == StatusAgendamento.DESMARCADO) {
            a.setDesmarcadoEm(inicio.minus(2, ChronoUnit.HOURS));
            a.setMotivoCancelamento(motivoCancelamento);
        }
        agendamentoRepository.save(a);
    }

    private void criarContato(
            Usuario u,
            Cliente c,
            String nome,
            String telefone,
            CanalContato canal,
            String assunto,
            String obs,
            StatusContato status,
            String motivoInsucesso,
            LocalDate data,
            ZoneId zone
    ) {
        Instant dataInstant = data.atTime(14, 0).atZone(zone).toInstant();
        Contato contato = new Contato();
        contato.setUsuario(u);
        contato.setCliente(c);
        contato.setNome(nome);
        contato.setTelefone(telefone);
        contato.setCanal(canal);
        contato.setAssunto(assunto);
        contato.setObservacoes(obs);
        contato.setStatus(status);
        contato.setMotivoInsucesso(motivoInsucesso);
        contato.setDataContato(dataInstant);
        if (status != StatusContato.PENDENTE) {
            contato.setResolvidoEm(dataInstant.plus(3, ChronoUnit.HOURS));
        }
        contatoRepository.save(contato);
    }

    private LocalDate dataSegura(YearMonth ym, int diaDesejado) {
        int dia = Math.min(Math.max(1, diaDesejado), ym.lengthOfMonth());
        return ym.atDay(dia);
    }
}
