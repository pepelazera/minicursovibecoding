package com.agendafacil.service;

import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.exception.RecursoNaoEncontradoException;
import com.agendafacil.exception.RegraNegocioException;
import com.agendafacil.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.time.DateTimeException;
import java.time.ZoneId;

@Component
public class UsuarioSupportService {

    public static final String FUSO_PADRAO = "America/Sao_Paulo";

    private final UsuarioRepository usuarioRepository;

    public UsuarioSupportService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Usuario buscarUsuarioObrigatorio(Long usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));
    }

    public ZoneId resolverZoneId(Usuario usuario) {
        String fuso = usuario.getFusoHorario();
        if (fuso == null || fuso.isBlank()) {
            return ZoneId.of(FUSO_PADRAO);
        }
        try {
            return ZoneId.of(fuso.trim());
        } catch (DateTimeException ex) {
            return ZoneId.of(FUSO_PADRAO);
        }
    }

    public String validarFusoHorarioOuPadrao(String fusoHorario) {
        if (fusoHorario == null || fusoHorario.isBlank()) {
            return FUSO_PADRAO;
        }
        String fusoLimpo = fusoHorario.trim();
        try {
            ZoneId.of(fusoLimpo);
            return fusoLimpo;
        } catch (DateTimeException ex) {
            throw new RegraNegocioException("Fuso horário inválido: " + fusoLimpo);
        }
    }
}
