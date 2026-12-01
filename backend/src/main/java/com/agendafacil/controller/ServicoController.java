package com.agendafacil.controller;

import com.agendafacil.dto.servico.ServicoRequest;
import com.agendafacil.dto.servico.ServicoResponse;
import com.agendafacil.security.UsuarioAutenticado;
import com.agendafacil.service.ServicoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/servicos")
public class ServicoController {

    private final ServicoService servicoService;

    public ServicoController(ServicoService servicoService) {
        this.servicoService = servicoService;
    }

    @GetMapping
    public ResponseEntity<List<ServicoResponse>> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(defaultValue = "false") boolean apenasAtivos
    ) {
        return ResponseEntity.ok(servicoService.listar(usuario.id(), apenasAtivos));
    }

    @PostMapping
    public ResponseEntity<ServicoResponse> criar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ServicoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(servicoService.criar(usuario.id(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServicoResponse> atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody ServicoRequest request
    ) {
        return ResponseEntity.ok(servicoService.atualizar(usuario.id(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        servicoService.excluir(usuario.id(), id);
        return ResponseEntity.noContent().build();
    }
}
