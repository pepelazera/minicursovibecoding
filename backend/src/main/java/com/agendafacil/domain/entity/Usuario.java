package com.agendafacil.domain.entity;

import com.agendafacil.domain.enums.RotuloCliente;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "usuario")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "senha_hash", nullable = false)
    private String senhaHash;

    @Column(name = "nome_negocio", nullable = false)
    private String nomeNegocio;

    @Column(name = "fuso_horario", nullable = false)
    private String fusoHorario = "America/Sao_Paulo";

    @Enumerated(EnumType.STRING)
    @Column(name = "rotulo_cliente", nullable = false)
    private RotuloCliente rotuloCliente = RotuloCliente.CLIENTE;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    public Usuario() {
    }

    @PrePersist
    public void prePersist() {
        if (criadoEm == null) {
            criadoEm = Instant.now();
        }
        if (fusoHorario == null || fusoHorario.isBlank()) {
            fusoHorario = "America/Sao_Paulo";
        }
        if (rotuloCliente == null) {
            rotuloCliente = RotuloCliente.CLIENTE;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getSenhaHash() {
        return senhaHash;
    }

    public void setSenhaHash(String senhaHash) {
        this.senhaHash = senhaHash;
    }

    public String getNomeNegocio() {
        return nomeNegocio;
    }

    public void setNomeNegocio(String nomeNegocio) {
        this.nomeNegocio = nomeNegocio;
    }

    public String getFusoHorario() {
        return fusoHorario;
    }

    public void setFusoHorario(String fusoHorario) {
        this.fusoHorario = fusoHorario;
    }

    public RotuloCliente getRotuloCliente() {
        return rotuloCliente;
    }

    public void setRotuloCliente(RotuloCliente rotuloCliente) {
        this.rotuloCliente = rotuloCliente;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public void setCriadoEm(Instant criadoEm) {
        this.criadoEm = criadoEm;
    }
}
