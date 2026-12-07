package com.prestalab.prestamos;

public record UserResponse(Long id, String username, String role, boolean active) {

    public static UserResponse from(Usuario usuario) {
        return new UserResponse(
                usuario.getId(),
                usuario.getUsername(),
                usuario.getRol().name(),
                usuario.isActivo()
        );
    }
}
