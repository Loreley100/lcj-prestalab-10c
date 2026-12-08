package com.prestalab.prestamos;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrestamoRepository extends JpaRepository<Prestamo, Long> {
    boolean existsByEquipoRefIdAndEstado(Long equipoId, String estado);

    boolean existsByEquipmentIdAndStatus(Long equipmentId, String status);

    boolean existsByStatusAndEquipmentIdIsNull(String status);

    @Query("select p.equipmentId from Prestamo p where p.status = :status and p.equipmentId is not null")
    List<Long> findEquipmentIdsByStatus(@Param("status") String status);
}
