package com.agendafacil.controller;

import com.agendafacil.domain.enums.StatusContato;
import com.agendafacil.dto.contato.AtualizarStatusContatoRequest;
import com.agendafacil.dto.contato.ContatoRequest;
import com.agendafacil.dto.contato.ContatoResponse;
import com.agendafacil.dto.contato.ResumoContatosResponse;
import com.agendafacil.security.UsuarioAutenticado;
import com.agendafacil.service.ContatoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contatos")
public class ContatoController {

    private final ContatoService contatoService;

    public ContatoController(ContatoService contatoService) {
        this.contatoService = contatoService;
    }

    @GetMapping
    public ResponseEntity<List<ContatoResponse>> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) String mes,
            @RequestParam(required = false) StatusContato status
    ) {
        return ResponseEntity.ok(contatoService.listarPorMes(usuario.id(), mes, status));
    }

    @GetMapping("/resumo")
    public ResponseEntity<ResumoContatosResponse> obterResumo(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) String mes
    ) {
        return ResponseEntity.ok(contatoService.obterResumoMensal(usuario.id(), mes));
    }

    @GetMapping("/pendentes-antigos")
    public ResponseEntity<List<ContatoResponse>> listarPendentesAntigos(
            @AuthenticationPrincipal UsuarioAutenticado usuario
    ) {
        return ResponseEntity.ok(contatoService.listarPendentesAntigos(usuario.id()));
    }

    @PostMapping
    public ResponseEntity<ContatoResponse> criar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ContatoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contatoService.criar(usuario.id(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ContatoResponse> atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody ContatoRequest request
    ) {
        return ResponseEntity.ok(contatoService.atualizar(usuario.id(), id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ContatoResponse> alterarStatus(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody AtualizarStatusContatoRequest request
    ) {
        return ResponseEntity.ok(contatoService.alterarStatus(usuario.id(), id, request));
    }
}
