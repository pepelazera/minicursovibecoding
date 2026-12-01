package com.agendafacil.controller;

import com.agendafacil.dto.configuracao.ConfiguracaoRequest;
import com.agendafacil.dto.configuracao.ConfiguracaoResponse;
import com.agendafacil.security.UsuarioAutenticado;
import com.agendafacil.service.ConfiguracaoService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracoes")
public class ConfiguracaoController {

    private final ConfiguracaoService configuracaoService;

    public ConfiguracaoController(ConfiguracaoService configuracaoService) {
        this.configuracaoService = configuracaoService;
    }

    @GetMapping
    public ResponseEntity<ConfiguracaoResponse> obter(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok(configuracaoService.obterConfiguracoes(usuario.id()));
    }

    @PutMapping
    public ResponseEntity<ConfiguracaoResponse> atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ConfiguracaoRequest request
    ) {
        return ResponseEntity.ok(configuracaoService.atualizarConfiguracoes(usuario.id(), request));
    }
}
