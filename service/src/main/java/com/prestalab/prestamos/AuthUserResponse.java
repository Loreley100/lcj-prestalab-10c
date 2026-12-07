package com.prestalab.prestamos;

public record AuthUserResponse(Long id, String username, String role) {

    public static AuthUserResponse from(UsuarioPrincipal principal) {
        return new AuthUserResponse(principal.getId(), principal.getUsername(), principal.getRol().name());
    }
}
