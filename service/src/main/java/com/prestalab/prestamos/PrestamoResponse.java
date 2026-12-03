package com.prestalab.prestamos;

public class PrestamoResponse {

    private final Long id;
    private final Long equipoId;
    private final String equipo;
    private final String equipoCodigo;
    private final String responsable;
    private final String estado;
    private final String registradoPor;

    public PrestamoResponse(Prestamo prestamo) {
        this.id = prestamo.getId();
        this.equipo = prestamo.getEquipo();
        Equipo ref = prestamo.getEquipoRef();
        this.equipoId = ref != null ? ref.getId() : null;
        this.equipoCodigo = ref != null ? ref.getCodigoInventario() : null;
        this.responsable = prestamo.getResponsable();
        this.estado = prestamo.getEstado();
        this.registradoPor = prestamo.getRegistradoPor();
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
}
