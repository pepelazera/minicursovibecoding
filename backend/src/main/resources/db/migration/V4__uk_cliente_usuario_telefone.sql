-- V4__uk_cliente_usuario_telefone.sql
-- Unicidade de telefone por conta de prestador (compatível com PostgreSQL 16 e H2)

ALTER TABLE cliente
    ADD CONSTRAINT uk_cliente_usuario_telefone UNIQUE (usuario_id, telefone);
