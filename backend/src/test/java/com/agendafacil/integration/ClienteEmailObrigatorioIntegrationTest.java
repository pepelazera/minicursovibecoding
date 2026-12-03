package com.agendafacil.integration;

import com.agendafacil.domain.entity.Cliente;
import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.dto.agendamento.AgendamentoRequest;
import com.agendafacil.dto.agendamento.NovoClienteRapidoRequest;
import com.agendafacil.dto.auth.CadastroRequest;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.servico.ServicoRequest;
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
    @DisplayName("Cadastro rápido no agendamento exige e-mail e completa o e-mail de cliente legado sem duplicar")
    void cadastroRapidoExigeEmailECompletaLegado() throws Exception {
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

        // Cliente legado (anterior à regra) gravado sem e-mail direto no banco
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailProf).orElseThrow();
        Cliente legado = new Cliente();
        legado.setUsuario(usuario);
        legado.setNome("Legado Sem Email");
        legado.setTelefone("+5531982220002");
        legado.setAtivo(true);
        long idLegado = clienteRepository.save(legado).getId();

        // Cadastro rápido com o mesmo telefone -> reaproveita o legado e preenche o e-mail
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("Legado Sem Email", "(31) 98222-0002", "Legado@Teste.com"), servicoId, 10))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(idLegado));

        assertThat(clienteRepository.findById(idLegado).orElseThrow().getEmail()).isEqualTo("legado@teste.com");

        // Cadastro rápido com e-mail diferente para cliente que já tem e-mail -> não sobrescreve
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(agendamentoRapido(
                                new NovoClienteRapidoRequest("Legado Sem Email", "31982220002", "outro@teste.com"), servicoId, 11))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(idLegado));

        assertThat(clienteRepository.findById(idLegado).orElseThrow().getEmail()).isEqualTo("legado@teste.com");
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
