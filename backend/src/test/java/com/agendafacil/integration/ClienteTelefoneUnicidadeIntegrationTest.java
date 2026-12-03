package com.agendafacil.integration;

import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.dto.agendamento.AgendamentoRequest;
import com.agendafacil.dto.agendamento.NovoClienteRapidoRequest;
import com.agendafacil.dto.auth.CadastroRequest;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.servico.ServicoRequest;
import com.fasterxml.jackson.databind.JsonNode;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClienteTelefoneUnicidadeIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Normaliza telefone no cadastro, busca com máscara, barra duplicado na mesma conta e libera em outra conta")
    void deveNormalizarEBarrarDuplicidadePorConta() throws Exception {
        String sufixo = UUID.randomUUID().toString().substring(0, 8);
        String tokenA = cadastrar("Profissional A", "profa_" + sufixo + "@teste.com");
        String tokenB = cadastrar("Profissional B", "profb_" + sufixo + "@teste.com");

        // 1. Cadastra com máscara na Conta A -> grava em +55
        MvcResult criado = mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("Maria Silva", "(11) 98888-7777", "maria@teste.com", null)
                        )))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.telefone").value("+5511988887777"))
                .andReturn();
        long idMaria = objectMapper.readTree(criado.getResponse().getContentAsString()).get("id").asLong();

        // 2. Busca por telefone formatado encontra o cliente normalizado
        mockMvc.perform(get("/api/clientes")
                        .param("busca", "(11) 98888")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(idMaria));

        // 3. Mesmo telefone com zero inicial na mesma Conta A -> 409 Conflict
        mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("Maria Duplicada", "011 98888-7777", "outra@teste.com", null)
                        )))
                .andExpect(status().isConflict());

        // 4. Mesmo telefone na Conta B -> 201 Created (isolamento por usuario_id)
        mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("Maria Conta B", "11988887777", "mariab@teste.com", null)
                        )))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.telefone").value("+5511988887777"));

        // 5. Telefone inválido sem DDD -> 422
        mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("Sem DDD", "98888-7777", "semddd@teste.com", null)
                        )))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    @DisplayName("Reativa cliente inativo mantendo histórico e resolverOuCriarCliente não duplica no agendamento rápido")
    void deveReativarClienteInativoENaoDuplicarNoAgendamentoRapido() throws Exception {
        String sufixo = UUID.randomUUID().toString().substring(0, 8);
        String token = cadastrar("Barbeiro", "barb_" + sufixo + "@teste.com");

        // Cria serviço
        MvcResult servicoRes = mockMvc.perform(post("/api/servicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ServicoRequest("Corte", 30, new BigDecimal("50.00"), true)
                        )))
                .andExpect(status().isCreated())
                .andReturn();
        long servicoId = objectMapper.readTree(servicoRes.getResponse().getContentAsString()).get("id").asLong();

        // 1. Cria agendamento com novoCliente ("Cadastrar na hora")
        AgendamentoRequest ag1 = new AgendamentoRequest(
                null,
                new NovoClienteRapidoRequest("João Rocha", "(21) 97777-6666", "joao.rocha@teste.com"),
                servicoId,
                null,
                LocalDate.of(2026, 12, 10),
                LocalTime.of(10, 0),
                null,
                null
        );
        MvcResult ag1Res = mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ag1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteTelefone").value("+5521977776666"))
                .andReturn();
        long clienteOriginalId = objectMapper.readTree(ag1Res.getResponse().getContentAsString()).get("clienteId").asLong();

        // 2. Novo agendamento rápido com o mesmo telefone em outro formato -> reaproveita o mesmo clienteId!
        AgendamentoRequest ag2 = new AgendamentoRequest(
                null,
                new NovoClienteRapidoRequest("João Rocha", "021977776666", "joao.rocha@teste.com"),
                servicoId,
                null,
                LocalDate.of(2026, 12, 11),
                LocalTime.of(11, 0),
                null,
                null
        );
        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ag2)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(clienteOriginalId));

        // Confirma apenas 1 cliente na listagem
        mockMvc.perform(get("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // 3. Exclui o cliente (como tem agendamentos, fica ativo = false)
        mockMvc.perform(delete("/api/clientes/" + clienteOriginalId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // 4. Recadastra o mesmo telefone -> reativa o MESMO clienteId mantendo os 2 agendamentos no histórico!
        mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ClienteRequest("João Rocha Reativado", "21 97777-6666", "joao@teste.com", "Voltou")
                        )))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(clienteOriginalId))
                .andExpect(jsonPath("$.nome").value("João Rocha Reativado"))
                .andExpect(jsonPath("$.telefone").value("+5521977776666"));

        mockMvc.perform(get("/api/clientes/" + clienteOriginalId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.historicoAgendamentos.length()").value(2));
    }

    private String cadastrar(String nome, String email) throws Exception {
        CadastroRequest req = new CadastroRequest(nome, email, "senha123", "Negócio " + nome, "America/Sao_Paulo", RotuloCliente.CLIENTE);
        MvcResult res = mockMvc.perform(post("/api/auth/cadastro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
