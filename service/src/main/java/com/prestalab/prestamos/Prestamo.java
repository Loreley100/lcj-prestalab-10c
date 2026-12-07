package com.prestalab.prestamos;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "prestamos")
public class Prestamo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Nombre del equipo tal como se registro. En prestamos nuevos se copia del
     * catalogo; en filas historicas conserva el texto original sin inventar
     * correspondencias entre unidades fisicas.
     */
    @Column(nullable = false, length = 120)
    private String equipo;

    /** Referencia al equipo del catalogo local. NULL solo en filas historicas. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "equipo_id")
    private Equipo equipoRef;

    @Column(nullable = false, length = 120)
    private String responsable;

    /** Estado historico local: PRESTADO / DEVUELTO. */
    @Column(nullable = false, length = 20)
    private String estado;

    /** Usuario autenticado que efectuo el prestamo (campo historico). */
    @Column(name = "registrado_por", length = 100)
    private String registradoPor;

    /** Prestatario local. NULL en filas historicas. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "borrower_id")
    private Borrower borrowerRef;

    /** Identificador del equipo en InventLab. NULL hasta habilitar la integracion. */
    @Column(name = "equipment_id_external")
    private Long equipmentId;

    /** Instantanea del codigo del equipo externo. */
    @Column(name = "equipment_code", length = 50)
    private String equipmentCode;

    /** Instantanea del nombre del equipo externo. */
    @Column(name = "equipment_name", length = 120)
    private String equipmentName;

    @Column(name = "issued_at")
    private LocalDateTime issuedAt;

    @Column(name = "due_at")
    private LocalDateTime dueAt;

    @Column(name = "returned_at")
    private LocalDateTime returnedAt;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    /** Estado contractual: ACTIVE / RETURNED. */
    @Column(length = 20)
    private String status;

    protected Prestamo() {
    }

    public Prestamo(Equipo equipoRef, String responsable, String registradoPor) {
        this.equipoRef = equipoRef;
        this.equipo = equipoRef.getNombre();
        this.responsable = responsable;
        this.estado = "PRESTADO";
        this.registradoPor = registradoPor;
        this.createdBy = registradoPor;
        this.status = "ACTIVE";
        this.issuedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() {
        return id;
    }

    public String getEquipo() {
        return equipo;
    }

    public void setEquipo(String equipo) {
        this.equipo = equipo;
    }

    public Equipo getEquipoRef() {
        return equipoRef;
    }

    public void setEquipoRef(Equipo equipoRef) {
        this.equipoRef = equipoRef;
    }

    public String getResponsable() {
        return responsable;
    }

    public void setResponsable(String responsable) {
        this.responsable = responsable;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getRegistradoPor() {
        return registradoPor;
    }

    public void setRegistradoPor(String registradoPor) {
        this.registradoPor = registradoPor;
    }

    public Borrower getBorrowerRef() {
        return borrowerRef;
    }

    public void setBorrowerRef(Borrower borrowerRef) {
        this.borrowerRef = borrowerRef;
    }

    public Long getEquipmentId() {
        return equipmentId;
    }

    public void setEquipmentId(Long equipmentId) {
        this.equipmentId = equipmentId;
    }

    public String getEquipmentCode() {
        return equipmentCode;
    }

    public void setEquipmentCode(String equipmentCode) {
        this.equipmentCode = equipmentCode;
    }

    public String getEquipmentName() {
        return equipmentName;
    }

    public void setEquipmentName(String equipmentName) {
        this.equipmentName = equipmentName;
    }

    public LocalDateTime getIssuedAt() {
        return issuedAt;
    }

    public void setIssuedAt(LocalDateTime issuedAt) {
        this.issuedAt = issuedAt;
    }

    public LocalDateTime getDueAt() {
        return dueAt;
    }

    public void setDueAt(LocalDateTime dueAt) {
        this.dueAt = dueAt;
    }

    public LocalDateTime getReturnedAt() {
        return returnedAt;
    }

    public void setReturnedAt(LocalDateTime returnedAt) {
        this.returnedAt = returnedAt;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
