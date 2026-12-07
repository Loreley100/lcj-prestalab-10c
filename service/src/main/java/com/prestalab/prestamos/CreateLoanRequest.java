package com.prestalab.prestamos;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public class CreateLoanRequest {

    private Long borrowerId;

    private Long equipmentId;

    private LocalDateTime dueAt;

    public CreateLoanRequest() {
    }

    public CreateLoanRequest(Long borrowerId, Long equipmentId, LocalDateTime dueAt) {
        this.borrowerId = borrowerId;
        this.equipmentId = equipmentId;
        this.dueAt = dueAt;
    }

    @NotNull(message = "El prestatario es obligatorio")
    public Long getBorrowerId() {
        return borrowerId;
    }

    public void setBorrowerId(Long borrowerId) {
        this.borrowerId = borrowerId;
    }

    @NotNull(message = "El equipo es obligatorio")
    public Long getEquipmentId() {
        return equipmentId;
    }

    public void setEquipmentId(Long equipmentId) {
        this.equipmentId = equipmentId;
    }

    @NotNull(message = "La fecha de vencimiento es obligatoria")
    public LocalDateTime getDueAt() {
        return dueAt;
    }

    public void setDueAt(LocalDateTime dueAt) {
        this.dueAt = dueAt;
    }
}
