package com.prestalab.prestamos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class PrestamoRequest {

    @NotNull(message = "El equipo es obligatorio")
    private Long equipoId;

    @NotBlank(message = "La persona responsable es obligatoria")
    private String responsable;

    public Long getEquipoId() {
        return equipoId;
    }

    public void setEquipoId(Long equipoId) {
        this.equipoId = equipoId;
    }

    public String getResponsable() {
        return responsable;
    }

    public void setResponsable(String responsable) {
        this.responsable = responsable;
    }
}
