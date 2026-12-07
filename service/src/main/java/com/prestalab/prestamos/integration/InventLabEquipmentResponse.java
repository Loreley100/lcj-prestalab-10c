package com.prestalab.prestamos.integration;

/**
 * Ficha de equipo que expone InventLab en sus endpoints internos de integracion.
 * El contrato documenta: id, code, name, category, laboratory y status.
 */
public record InventLabEquipmentResponse(
        Long id,
        String code,
        String name,
        String category,
        String laboratory,
        String status) {
}
