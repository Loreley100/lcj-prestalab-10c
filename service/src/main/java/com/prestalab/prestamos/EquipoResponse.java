package com.prestalab.prestamos;

public class EquipoResponse {

    private final Long id;
    private final String codigoInventario;
    private final String nombre;
    private final Long categoriaId;
    private final String categoriaNombre;
    private final boolean activo;

    public EquipoResponse(Equipo equipo) {
        this.id = equipo.getId();
        this.codigoInventario = equipo.getCodigoInventario();
        this.nombre = equipo.getNombre();
        this.categoriaId = equipo.getCategoria().getId();
        this.categoriaNombre = equipo.getCategoria().getNombre();
        this.activo = equipo.isActivo();
    }

    public Long getId() {
        return id;
    }

    public String getCodigoInventario() {
        return codigoInventario;
    }

    public String getNombre() {
        return nombre;
    }

    public Long getCategoriaId() {
        return categoriaId;
    }

    public String getCategoriaNombre() {
        return categoriaNombre;
    }

    public boolean isActivo() {
        return activo;
    }
}