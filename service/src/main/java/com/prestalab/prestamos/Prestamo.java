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

    /** Referencia al equipo del catalogo. NULL solo en filas historicas. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "equipo_id")
    private Equipo equipoRef;

    @Column(nullable = false, length = 120)
    private String responsable;

    @Column(nullable = false, length = 20)
    private String estado;

    /** Usuario autenticado que efectuo el prestamo. */
    @Column(name = "registrado_por", length = 100)
    private String registradoPor;

    protected Prestamo() {
    }

    public Prestamo(Equipo equipoRef, String responsable, String registradoPor) {
        this.equipoRef = equipoRef;
        this.equipo = equipoRef.getNombre();
        this.responsable = responsable;
        this.estado = "PRESTADO";
        this.registradoPor = registradoPor;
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
}
