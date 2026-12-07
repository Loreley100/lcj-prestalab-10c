-- Fase 2.2: prestatarios y estructura incremental de prestamos.
-- Migracion aditiva: no modifica V1-V4 ni altera textos, IDs, estados o fechas historicas.

CREATE TABLE IF NOT EXISTS borrowers (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    borrower_type VARCHAR(20) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Referencias externas de InventLab separadas de las referencias locales (equipo_id).
ALTER TABLE prestamos
    ADD COLUMN borrower_id BIGINT NULL DEFAULT NULL,
    ADD COLUMN equipment_id_external BIGINT NULL DEFAULT NULL,
    ADD COLUMN equipment_code VARCHAR(50) NULL DEFAULT NULL,
    ADD COLUMN equipment_name VARCHAR(120) NULL DEFAULT NULL,
    ADD COLUMN issued_at DATETIME NULL DEFAULT NULL,
    ADD COLUMN due_at DATETIME NULL DEFAULT NULL,
    ADD COLUMN returned_at DATETIME NULL DEFAULT NULL,
    ADD COLUMN created_by VARCHAR(100) NULL DEFAULT NULL,
    ADD COLUMN status VARCHAR(20) NULL DEFAULT NULL;

ALTER TABLE prestamos
    ADD CONSTRAINT fk_prestamos_borrower
    FOREIGN KEY (borrower_id) REFERENCES borrowers(id);

-- Mapeo determinista del estado contractual. No inventa fechas ni referencias externas.
UPDATE prestamos
SET status = CASE estado
    WHEN 'PRESTADO' THEN 'ACTIVE'
    WHEN 'DEVUELTO' THEN 'RETURNED'
    ELSE NULL
END
WHERE status IS NULL;

-- created_by se deriva del dato historico registrado_por cuando existe.
UPDATE prestamos
SET created_by = registrado_por
WHERE created_by IS NULL AND registrado_por IS NOT NULL;

CREATE INDEX idx_prestamos_borrower ON prestamos (borrower_id);
CREATE INDEX idx_prestamos_status ON prestamos (status);

-- Exclusion atomica futura para equipos externos activos. Los historicos tienen
-- equipment_id_external NULL, por lo que el indice unico no los afecta.
ALTER TABLE prestamos
    ADD COLUMN external_active_equipment_id BIGINT
    GENERATED ALWAYS AS (CASE WHEN status = 'ACTIVE' THEN equipment_id_external ELSE NULL END) STORED;

CREATE UNIQUE INDEX uq_prestamos_external_equipo_activo ON prestamos (external_active_equipment_id);
