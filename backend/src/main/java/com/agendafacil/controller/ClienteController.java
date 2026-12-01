package com.agendafacil.controller;

import com.agendafacil.dto.cliente.ClienteDetalheResponse;
import com.agendafacil.dto.cliente.ClienteRequest;
import com.agendafacil.dto.cliente.ClienteResponse;
import com.agendafacil.security.UsuarioAutenticado;
import com.agendafacil.service.ClienteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteService clienteService;

    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @GetMapping
    public ResponseEntity<List<ClienteResponse>> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) String busca
    ) {
        return ResponseEntity.ok(clienteService.listar(usuario.id(), busca));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClienteDetalheResponse> buscarDetalhe(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(clienteService.buscarDetalhe(usuario.id(), id));
    }

    @PostMapping
    public ResponseEntity<ClienteResponse> criar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ClienteRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clienteService.criar(usuario.id(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClienteResponse> atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id,
            @Valid @RequestBody ClienteRequest request
    ) {
        return ResponseEntity.ok(clienteService.atualizar(usuario.id(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable Long id
    ) {
        clienteService.excluir(usuario.id(), id);
        return ResponseEntity.noContent().build();
    }
}
