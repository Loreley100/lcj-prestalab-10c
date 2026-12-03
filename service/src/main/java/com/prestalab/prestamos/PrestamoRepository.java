package com.prestalab.prestamos;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrestamoRepository extends JpaRepository<Prestamo, Long> {
    boolean existsByEquipoIgnoreCaseAndEstado(String equipo, String estado);
    boolean existsByEquipoRefIdAndEstado(Long equipoId, String estado);
}
