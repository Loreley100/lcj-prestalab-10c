package com.prestalab.prestamos;

import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
        @Size(min = 1, max = 100, message = "El nombre de usuario debe tener entre 1 y 100 caracteres")
        String username,

        Usuario.Rol role,

        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String password
) {
}
