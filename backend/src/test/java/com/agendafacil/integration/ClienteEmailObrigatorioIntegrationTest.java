package com.agendafacil.integration;

import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.dto.agendamento.AgendamentoRequest;
import com.agendafacil.dto.agendamento.NovoClienteRapidoRequest;
import com.agendafacil.dto.auth.CadastroRequest;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.servico.ServicoRequest;
import com.agendafacil.repository.AgendamentoRepository;
import com.agendafacil.repository.ClienteRepository;
import com.agendafacil.repository.UsuarioRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClienteEmailObrigatorioIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Test
    @DisplayName("Cadastro e edição de cliente exigem e-mail válido e gravam o e-mail em minúsculas")
    void cadastroEEdicaoExigemEmailValido() throws Exception {
        String token = cadastrar("prof_" + UUID.randomUUID().toString().substring(0, 8) + "@teste.com");

        // Sem e-mail -> 400 apontando o campo
        postarCliente(token, new ClienteRequest("Sem Email", "(11) 98111-0001", null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").value("O e-mail é obrigatório."));

        // E-mail em branco -> 400
        postarCliente(token, new ClienteRequest("Email Branco", "(11) 98111-0002", "   ", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").exists());

        // E-mail inválido -> 400
        postarCliente(token, new ClienteRequest("Email Invalido", "(11) 98111-0003", "nao-e-email", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").value("Informe um e-mail válido."));

        // E-mail válido com maiúsculas -> 201 e gravado em minúsculas
        MvcResult criado = postarCliente(token, new ClienteRequest("Carla Dias", "(11) 98111-0004", "Carla.Dias@Teste.COM", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("carla.dias@teste.com"))
                .andReturn();
        long idCarla = objectMapper.readTree(criado.getResponse().getContentAsString()).get("id").asLong();

        // Edição sem e-mail -> 400
        mockMvc.perform(put("/api/clientes/" + idCarla)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("Carla Dias", "(11) 98111-0004", null, null)
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").exists());
    }

    @Test
    @DisplayName("Cadastro rápido: barra telefone de cliente ativo com nome diferente (409 intacto) e reaproveita quando nome é igual")
    void cadastroRapidoValidaNomeDoClienteAtivoEReaproveitaQuandoIgual() throws Exception {
        String emailProf = "prof_" + UUID.randomUUID().toString().substring(0, 8) + "@teste.com";
        String token = cadastrar(emailProf);
        long servicoId = criarServico(token);

        // Cadastro rápido sem e-mail -> 400 no campo aninhado
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("Sem Email", "(31) 98222-0001", null), servicoId, 9))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['novoCliente.email']").value("O e-mail do cliente é obrigatório."));

        // Cliente legado ativo gravado sem e-mail direto no banco
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailProf).orElseThrow();
        Cliente legado = new Cliente();
        legado.setUsuario(usuario);
        legado.setNome("João Conceição");
        legado.setTelefone("+5531982220002");
        legado.setObservacoes("Cliente antigo");
        legado.setAtivo(true);
        long idLegado = clienteRepository.save(legado).getId();

        // 1a) Mesmo telefone de cliente ativo (mesmo sem e-mail), porém NOME DIFERENTE -> 409 e cadastro intacto
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("Pedro Alves", "(31) 98222-0002", "pedro@teste.com"), servicoId, 10))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Este telefone já pertence a João Conceição. Selecione o cliente na lista."));

        Cliente legadoAposConflito = clienteRepository.findById(idLegado).orElseThrow();
        assertThat(legadoAposConflito.getNome()).isEqualTo("João Conceição");
        assertThat(legadoAposConflito.getEmail()).isNull();
        assertThat(legadoAposConflito.getObservacoes()).isEqualTo("Cliente antigo");
        assertThat(agendamentoRepository.existsByClienteId(idLegado)).isFalse();

        // 2) Nome IGUAL (diferindo em maiúsculas, acentos e espaços extras) e cliente sem e-mail -> 201 e preenche o e-mail
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("  JOAO   CONCEICAO  ", "(31) 98222-0002", "Joao.Conceicao@Teste.com"), servicoId, 10))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(idLegado));

        Cliente legadoComEmail = clienteRepository.findById(idLegado).orElseThrow();
        assertThat(legadoComEmail.getNome()).isEqualTo("João Conceição");
        assertThat(legadoComEmail.getEmail()).isEqualTo("joao.conceicao@teste.com");
        assertThat(legadoComEmail.getObservacoes()).isEqualTo("Cliente antigo");

        // 3) Nome IGUAL (diferindo em maiúsculas/acentos/espaços) e cliente JÁ COM e-mail -> 201 e mantém o e-mail original
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("joão  conceicao", "031982220002", "outro@teste.com"), servicoId, 11))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(idLegado));

        assertThat(clienteRepository.findById(idLegado).orElseThrow().getEmail()).isEqualTo("joao.conceicao@teste.com");

        // 1b) Cliente ativo já com e-mail + tentativa com NOME DIFERENTE -> 409 e cadastro intacto
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("Maria Souza", "31 98222-0002", "maria@teste.com"), servicoId, 12))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Este telefone já pertence a João Conceição. Selecione o cliente na lista."));

        Cliente legadoFinal = clienteRepository.findById(idLegado).orElseThrow();
        assertThat(legadoFinal.getNome()).isEqualTo("João Conceição");
        assertThat(legadoFinal.getEmail()).isEqualTo("joao.conceicao@teste.com");
        assertThat(legadoFinal.getObservacoes()).isEqualTo("Cliente antigo");
    }

    private org.springframework.test.web.servlet.ResultActions postarCliente(String token, ClienteRequest req) throws Exception {
        return mockMvc.perform(post("/api/clientes")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)));
    }

    private AgendamentoRequest agendamentoRapido(NovoClienteRapidoRequest novoCliente, long servicoId, int hora) {
        return new AgendamentoRequest(
                null,
                novoCliente,
                servicoId,
                null,
                LocalDate.of(2026, 12, 15),
                LocalTime.of(hora, 0),
                null,
                null
        );
    }

    private long criarServico(String token) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/servicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ServicoRequest("Corte", 30, new BigDecimal("50.00"), true)
                        )))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private String cadastrar(String email) throws Exception {
        CadastroRequest req = new CadastroRequest("Profissional", email, "senha123", "Negócio Teste", "America/Sao_Paulo", RotuloCliente.CLIENTE);
        MvcResult res = mockMvc.perform(post("/api/auth/cadastro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }
}
