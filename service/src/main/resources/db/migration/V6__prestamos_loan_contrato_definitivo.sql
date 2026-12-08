-- Fase 2.4: contrato definitivo de préstamos (/loans, vencimiento, devolucion).
-- Migracion aditiva: V1-V5 sin cambios. El indice atomico de equipo externo activo
-- ya se creo en V5 (external_active_equipment_id + unique index); esta migracion
-- solo agrega un indice de soporte para consultas por equipo externo.

CREATE INDEX idx_prestamos_equipment_external
    ON prestamos (equipment_id_external);
