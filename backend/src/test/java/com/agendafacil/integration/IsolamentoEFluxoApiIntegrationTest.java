package com.agendafacil.integration;

import com.agendafacil.domain.enums.CanalContato;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.dto.agendamento.AgendamentoRequest;
import com.agendafacil.dto.agendamento.DesmarcarRequest;
import com.agendafacil.dto.auth.CadastroRequest;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.contato.AtualizarStatusContatoRequest;
import com.agendafacil.dto.contato.ContatoRequest;
import com.agendafacil.dto.servico.ServicoRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.*;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IsolamentoEFluxoApiIntegrationTest {

    @TestConfiguration
    static class TestClockConfig {
        @Bean
        @Primary
        public Clock fixedClock() {
            // Segunda-feira, 30/11/2026 às 15:00 America/Sao_Paulo
            return Clock.fixed(
                    ZonedDateTime.of(2026, 11, 30, 15, 0, 0, 0, ZoneId.of("America/Sao_Paulo")).toInstant(),
                    ZoneOffset.UTC
            );
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Um usuário não consegue acessar ou alterar dados de outro (deve retornar 404)")
    void usuarioNaoAcessaDadosDeOutroRetornando404() throws Exception {
        String tokenA = cadastrarEObterToken("Ana Médica", "ana@clinica.com", "Clínica Ana", RotuloCliente.PACIENTE);
        String tokenB = cadastrarEObterToken("Beto Barbeiro", "beto@barbearia.com", "Barbearia Beto", RotuloCliente.CLIENTE);

        // Usuário A cria serviço, cliente, agendamento e contato
        Long servicoA = criarServico(tokenA, "Consulta", 30, "200.00");
        Long clienteA = criarCliente(tokenA, "Maria Souza", "(11) 98888-7777");
        Long agendamentoA = criarAgendamento(tokenA, clienteA, servicoA, LocalDate.of(2026, 12, 2), LocalTime.of(10, 0));
        Long contatoA = criarContato(tokenA, "Pedro Lima", "(11) 97777-6666", LocalDate.of(2026, 11, 25));

        // Usuário B tenta ler/alterar/excluir recursos do Usuário A -> todos retornam 404
        mockMvc.perform(get("/api/clientes/" + clienteA)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/clientes/" + clienteA)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ClienteRequest("Invasão", "(11) 90000-0000", "invasao@teste.com", null))))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/servicos/" + servicoA)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/agendamentos/" + agendamentoA + "/concluir")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/agendamentos/" + agendamentoA + "/desmarcar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new DesmarcarRequest("Tentativa"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/contatos/" + contatoA + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AtualizarStatusContatoRequest(StatusContato.CONCLUIDO, null))))
                .andExpect(status().isNotFound());

        // Listagens do Usuário B devem vir vazias
        mockMvc.perform(get("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    @DisplayName("Integração fim-a-fim: fronteira domingo 23:59 vs segunda 00:00 via HTTP e fluxo Desfazer (reabrir)")
    void fronteiraSemanaEFluxoReabrirViaHttp() throws Exception {
        String token = cadastrarEObterToken("Paulo Personal", "paulo@treino.com", "Studio Paulo", RotuloCliente.ALUNO);
        Long servicoId = criarServico(token, "Treino Funcional", 60, "120.00");
        Long clienteId = criarCliente(token, "Carlos Mendes", "(11) 96666-5555");

        // Semana atual do clock fixo: seg 30/11/2026 a dom 06/12/2026
        Long agDomingo2359 = criarAgendamento(token, clienteId, servicoId, LocalDate.of(2026, 12, 6), LocalTime.of(23, 59));
        Long agSegunda0000 = criarAgendamento(token, clienteId, servicoId, LocalDate.of(2026, 12, 7), LocalTime.of(0, 0));

        // Verifica que domingo 23:59 está em /semana (dia 6 = índice 6)
        mockMvc.perform(get("/api/agendamentos/semana")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[6].agendamentos.length()").value(1))
                .andExpect(jsonPath("$.dias[6].agendamentos[0].id").value(agDomingo2359));

        // Verifica que segunda 00:00 está em /fila
        mockMvc.perform(get("/api/agendamentos/fila")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].rotulo").value("Semana de 07/12 a 13/12"))
                .andExpect(jsonPath("$[0].agendamentos[0].id").value(agSegunda0000));

        // Conclui agDomingo2359 -> tenta desmarcar (422) -> reabre -> volta para AGENDADO
        mockMvc.perform(patch("/api/agendamentos/" + agDomingo2359 + "/concluir")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"));

        mockMvc.perform(patch("/api/agendamentos/" + agDomingo2359 + "/desmarcar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(patch("/api/agendamentos/" + agDomingo2359 + "/reabrir")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGENDADO"));
    }

    private String cadastrarEObterToken(String nome, String email, String negocio, RotuloCliente rotulo) throws Exception {
        CadastroRequest req = new CadastroRequest(nome, email, "senha123", negocio, "America/Sao_Paulo", rotulo);
        MvcResult res = mockMvc.perform(post("/api/auth/cadastro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private Long criarServico(String token, String nome, int duracao, String preco) throws Exception {
        ServicoRequest req = new ServicoRequest(nome, duracao, new BigDecimal(preco), true);
        MvcResult res = mockMvc.perform(post("/api/servicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private Long criarCliente(String token, String nome, String telefone) throws Exception {
        ClienteRequest req = new ClienteRequest(nome, telefone, "cliente." + System.nanoTime() + "@teste.com", null);
        MvcResult res = mockMvc.perform(post("/api/clientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private Long criarAgendamento(String token, Long clienteId, Long servicoId, LocalDate data, LocalTime hora) throws Exception {
        AgendamentoRequest req = new AgendamentoRequest(clienteId, null, servicoId, null, data, hora, null, "Obs");
        MvcResult res = mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private Long criarContato(String token, String nome, String telefone, LocalDate data) throws Exception {
        ContatoRequest req = new ContatoRequest(null, nome, telefone, CanalContato.WHATSAPP, "Orçamento", null, data, null, StatusContato.PENDENTE, null);
        MvcResult res = mockMvc.perform(post("/api/contatos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }
}
