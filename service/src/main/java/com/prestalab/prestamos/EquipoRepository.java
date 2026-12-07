package com.prestalab.prestamos;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EquipoRepository extends JpaRepository<Equipo, Long> {
    boolean existsByCodigoInventario(String codigoInventario);
    boolean existsByCodigoInventarioAndIdNot(String codigoInventario, Long id);
    boolean existsByCategoriaId(Long categoriaId);
    long countByCategoriaIdAndActivoTrue(Long categoriaId);

    /**
     * Bloqueo pesimista de escritura (SELECT ... FOR UPDATE en MySQL) para
     * serializar las solicitudes de prestamo del mismo equipo.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Equipo e where e.id = :id")
    Optional<Equipo> findByIdForUpdate(@Param("id") Long id);
}
