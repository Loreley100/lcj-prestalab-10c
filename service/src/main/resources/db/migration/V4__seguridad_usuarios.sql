-- Fase 2.1: nombre de rol comun y estado activo de usuarios.
-- Conserva IDs, contrasenas (hash), historial y prestamos existentes.
-- El rol puede existir como ENUM o VARCHAR segun el volumen; se normaliza a VARCHAR.
ALTER TABLE usuarios
    MODIFY COLUMN rol VARCHAR(20) NOT NULL;

UPDATE usuarios
SET rol = 'SUPER_ADMIN'
WHERE rol = 'SUPERADMIN';

ALTER TABLE usuarios
    ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1;

CREATE INDEX idx_usuarios_rol_activo ON usuarios (rol, activo);
