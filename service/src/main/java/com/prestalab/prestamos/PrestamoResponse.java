package com.prestalab.prestamos;

import java.time.LocalDateTime;

public class PrestamoResponse {

    private final Long id;
    private final Long equipoId;
    private final String equipo;
    private final String equipoCodigo;
    private final String responsable;
    private final String estado;
    private final String registradoPor;

    private final Long borrowerId;
    private final Long equipmentId;
    private final String equipmentCode;
    private final String equipmentName;
    private final LocalDateTime issuedAt;
    private final LocalDateTime dueAt;
    private final LocalDateTime returnedAt;
    private final String createdBy;
    private final String status;

    public PrestamoResponse(Prestamo prestamo) {
        this.id = prestamo.getId();
        this.equipo = prestamo.getEquipo();
        Equipo ref = prestamo.getEquipoRef();
        this.equipoId = ref != null ? ref.getId() : null;
        this.equipoCodigo = ref != null ? ref.getCodigoInventario() : null;
        this.responsable = prestamo.getResponsable();
        this.estado = prestamo.getEstado();
        this.registradoPor = prestamo.getRegistradoPor();

        Borrower borrower = prestamo.getBorrowerRef();
        this.borrowerId = borrower != null ? borrower.getId() : null;
        this.equipmentId = prestamo.getEquipmentId();
        this.equipmentCode = prestamo.getEquipmentCode();
        this.equipmentName = prestamo.getEquipmentName();
        this.issuedAt = prestamo.getIssuedAt();
        this.dueAt = prestamo.getDueAt();
        this.returnedAt = prestamo.getReturnedAt();
        this.createdBy = prestamo.getCreatedBy();
        this.status = prestamo.getStatus();
    }

    public Long getId() {
        return id;
    }

    public Long getEquipoId() {
        return equipoId;
    }

    public String getEquipo() {
        return equipo;
    }

    public String getEquipoCodigo() {
        return equipoCodigo;
    }

    public String getResponsable() {
        return responsable;
    }

    public String getEstado() {
        return estado;
    }

    public String getRegistradoPor() {
        return registradoPor;
    }

    public Long getBorrowerId() {
        return borrowerId;
    }

    public Long getEquipmentId() {
        return equipmentId;
    }

    public String getEquipmentCode() {
        return equipmentCode;
    }

    public String getEquipmentName() {
        return equipmentName;
    }

    public LocalDateTime getIssuedAt() {
        return issuedAt;
    }

    public LocalDateTime getDueAt() {
        return dueAt;
    }

    public LocalDateTime getReturnedAt() {
        return returnedAt;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public String getStatus() {
        return status;
    }
}
