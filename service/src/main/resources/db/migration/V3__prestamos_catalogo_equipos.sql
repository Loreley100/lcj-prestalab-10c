-- Conecta los prestamos con el catalogo real de equipos.
-- Las filas historicas conservan su texto original y quedan con equipo_id NULL;
-- los prestamos nuevos deben referenciar un equipo existente.
ALTER TABLE prestamos
    ADD COLUMN equipo_id BIGINT NULL DEFAULT NULL,
    ADD COLUMN registrado_por VARCHAR(100) NULL DEFAULT NULL;

ALTER TABLE prestamos
    ADD CONSTRAINT fk_prestamos_equipo
    FOREIGN KEY (equipo_id) REFERENCES equipos(id);

-- Restriccion de MySQL: como maximo un prestamo activo (PRESTADO) por equipo.
-- La columna generada vale NULL para filas historicas y para prestamos devueltos,
-- por lo que el indice unico solo limita los prestamos activos enlazados.
ALTER TABLE prestamos
    ADD COLUMN equipo_activo_id BIGINT
    GENERATED ALWAYS AS (CASE WHEN estado = 'PRESTADO' THEN equipo_id ELSE NULL END) STORED;

CREATE UNIQUE INDEX uq_prestamos_equipo_activo ON prestamos (equipo_activo_id);
