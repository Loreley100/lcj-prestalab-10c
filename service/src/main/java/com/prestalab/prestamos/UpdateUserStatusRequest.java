package com.prestalab.prestamos;

import jakarta.validation.constraints.NotNull;

public record UpdateUserStatusRequest(
        @NotNull(message = "El estado activo es obligatorio")
        Boolean active
) {
}
