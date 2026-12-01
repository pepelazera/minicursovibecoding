package com.agendafacil.controller;

import com.agendafacil.domain.enums.StatusAgendamento;
import com.agendafacil.dto.agendamento.*;
import com.agendafacil.dto.comum.PaginaResponse;
import com.agendafacil.security.UsuarioAutenticado;
import com.agendafacil.service.AgendamentoService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/agendamentos")
public class AgendamentoController {

    private final AgendamentoService agendamentoService;

    public AgendamentoController(AgendamentoService agendamentoService) {
        this.agendamentoService = agendamentoService;
    }

    @GetMapping("/semana")
    public ResponseEntity<SemanaAgendaResponse> obterSemana(
            @AuthenticationPrincipal UsuarioAutenticado usuario
    ) {
        return ResponseEntity.ok(agendamentoService.obterSemanaAtual(usuario.id()));
    }

    @GetMapping("/fila")
    public ResponseEntity<List<GrupoFilaSemanaResponse>> obterFila(
            @AuthenticationPrincipal UsuarioAutenticado usuario
    ) {
        return ResponseEntity.ok(agendamentoService.obterFilaEspera(usuario.id()));
    }

    @GetMapping("/sem-baixa")
    public ResponseEntity<List<AgendamentoResponse>> listarSemBaixa(
            @AuthenticationPrincipal UsuarioAutenticado usuario
    ) {
        return ResponseEntity.ok(agendamentoService.listarSemBaixa(usuario.id()));
    }

    @GetMapping("/historico")
    public ResponseEntity<PaginaResponse<AgendamentoResponse>> buscarHistorico(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam StatusAgendamento status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate,
            @RequestParam(required = false) String busca,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(agendamentoService.buscarHistorico(usuario.id(), status, de, ate, busca, page, size));
    }

    @GetMapping("/conflitos")
    public ResponseEntity<List<AgendamentoResponse>> verificarConflitos(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) Instant inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime horario,
            @RequestParam(required = false) Integer duracaoMinutos,
            @RequestParam(required = false) Long ignorarId
    ) {
        return ResponseEntity.ok(
                agendamentoService.verificarConflitos(usuario.id(), inicio, data, horario, duracaoMinutos, ignorarId)
        );
    }

    @PostMapping
    public ResponseEntity<AgendamentoResponse> criar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody AgendamentoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(agendamentoService.criar(usuario.id(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AgendamentoResponse> atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody AgendamentoRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.atualizar(usuario.id(), id, request));
    }

    @PatchMapping("/{id}/concluir")
    public ResponseEntity<AgendamentoResponse> concluir(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(agendamentoService.concluir(usuario.id(), id));
    }

    @PatchMapping("/{id}/desmarcar")
    public ResponseEntity<AgendamentoResponse> desmarcar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) DesmarcarRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.desmarcar(usuario.id(), id, request));
    }

    @PatchMapping("/{id}/reagendar")
    public ResponseEntity<AgendamentoResponse> reagendar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody ReagendarRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.reagendar(usuario.id(), id, request));
    }

    @PatchMapping("/{id}/reabrir")
    public ResponseEntity<AgendamentoResponse> reabrir(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(agendamentoService.reabrir(usuario.id(), id));
    }
}
