package com.prestalab.prestamos;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "prestamos")
public class Prestamo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String equipo;

    @Column(nullable = false, length = 120)
    private String responsable;

    @Column(nullable = false, length = 20)
    private String estado;

    protected Prestamo() {
    }

    public Prestamo(String equipo, String responsable) {
        this.equipo = equipo;
        this.responsable = responsable;
        this.estado = "PRESTADO";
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
}