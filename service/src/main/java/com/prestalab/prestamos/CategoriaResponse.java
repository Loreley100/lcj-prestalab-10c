package com.prestalab.prestamos;

public class CategoriaResponse {

    private final Long id;
    private final String nombre;
    private final boolean activo;

    public CategoriaResponse(Categoria categoria) {
        this.id = categoria.getId();
        this.nombre = categoria.getNombre();
        this.activo = categoria.isActivo();
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public boolean isActivo() {
        return activo;
    }
}