package com.prestalab.prestamos;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EquipoRepository extends JpaRepository<Equipo, Long> {
    boolean existsByCodigoInventario(String codigoInventario);
    boolean existsByCodigoInventarioAndIdNot(String codigoInventario, Long id);
    boolean existsByCategoriaId(Long categoriaId);
    long countByCategoriaIdAndActivoTrue(Long categoriaId);
}