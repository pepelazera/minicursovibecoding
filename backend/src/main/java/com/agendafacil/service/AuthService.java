package com.agendafacil.service;

import com.agendafacil.domain.entity.Usuario;
import com.agendafacil.domain.enums.RotuloCliente;
import com.agendafacil.dto.auth.AuthResponse;
import com.agendafacil.dto.auth.CadastroRequest;
import com.agendafacil.dto.auth.LoginRequest;
import com.agendafacil.dto.auth.UsuarioResponse;
import com.agendafacil.exception.ConflitoDadosException;
import com.agendafacil.exception.CredenciaisInvalidasException;
import com.agendafacil.repository.UsuarioRepository;
import com.agendafacil.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioSupportService usuarioSupportService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UsuarioRepository usuarioRepository,
            UsuarioSupportService usuarioSupportService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioSupportService = usuarioSupportService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse cadastrar(CadastroRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(emailNormalizado)) {
            throw new ConflitoDadosException("Já existe uma conta cadastrada com este e-mail.");
        }

        Usuario usuario = new Usuario();
        usuario.setNome(request.nome().trim());
        usuario.setEmail(emailNormalizado);
        usuario.setSenhaHash(passwordEncoder.encode(request.senha()));
        usuario.setNomeNegocio(request.nomeNegocio().trim());
        usuario.setFusoHorario(usuarioSupportService.validarFusoHorarioOuPadrao(request.fusoHorario()));
        usuario.setRotuloCliente(request.rotuloCliente() != null ? request.rotuloCliente() : RotuloCliente.CLIENTE);

        Usuario salvo = usuarioRepository.save(usuario);
        String token = jwtService.gerarToken(salvo.getId(), salvo.getEmail());
        return new AuthResponse(token, paraUsuarioResponse(salvo));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailNormalizado)
                .orElseThrow(() -> new CredenciaisInvalidasException("E-mail ou senha incorretos."));

        if (!passwordEncoder.matches(request.senha(), usuario.getSenhaHash())) {
            throw new CredenciaisInvalidasException("E-mail ou senha incorretos.");
        }

        String token = jwtService.gerarToken(usuario.getId(), usuario.getEmail());
        return new AuthResponse(token, paraUsuarioResponse(usuario));
    }

    public static UsuarioResponse paraUsuarioResponse(Usuario u) {
        return new UsuarioResponse(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getNomeNegocio(),
                u.getFusoHorario(),
                u.getRotuloCliente()
        );
    }
}
