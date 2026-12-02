-- Esquema inicial de PrestaLab (fase 1).
-- Crea las tablas prestamos y usuarios si no existen.
-- Compatible con bases nuevas y con volúmenes existentes.

CREATE TABLE IF NOT EXISTS prestamos (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    equipo VARCHAR(120) NOT NULL,
    responsable VARCHAR(120) NOT NULL,
    estado VARCHAR(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;