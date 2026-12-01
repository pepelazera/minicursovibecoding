package com.agendafacil.service;

import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.dto.configuracao.ConfiguracaoRequest;
import com.agendafacil.dto.configuracao.ConfiguracaoResponse;
import com.agendafacil.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConfiguracaoService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioSupportService usuarioSupportService;

    public ConfiguracaoService(UsuarioRepository usuarioRepository, UsuarioSupportService usuarioSupportService) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioSupportService = usuarioSupportService;
    }

    @Transactional(readOnly = true)
    public ConfiguracaoResponse obterConfiguracoes(Long usuarioId) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        return paraResponse(usuario);
    }

    @Transactional
    public ConfiguracaoResponse atualizarConfiguracoes(Long usuarioId, ConfiguracaoRequest request) {
        Usuario usuario = usuarioSupportService.buscarUsuarioObrigatorio(usuarioId);
        usuario.setNome(request.nome().trim());
        usuario.setNomeNegocio(request.nomeNegocio().trim());
        usuario.setFusoHorario(usuarioSupportService.validarFusoHorarioOuPadrao(request.fusoHorario()));
        usuario.setRotuloCliente(request.rotuloCliente());

        Usuario salvo = usuarioRepository.save(usuario);
        return paraResponse(salvo);
    }

    private ConfiguracaoResponse paraResponse(Usuario u) {
        return new ConfiguracaoResponse(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getNomeNegocio(),
                u.getFusoHorario(),
                u.getRotuloCliente()
        );
    }
}
