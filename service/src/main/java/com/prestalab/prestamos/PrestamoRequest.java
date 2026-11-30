package com.prestalab.prestamos;

import jakarta.validation.constraints.NotBlank;

public class PrestamoRequest {

    @NotBlank(message = "El equipo es obligatorio")
    private String equipo;

    @NotBlank(message = "La persona responsable es obligatoria")
    private String responsable;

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
}