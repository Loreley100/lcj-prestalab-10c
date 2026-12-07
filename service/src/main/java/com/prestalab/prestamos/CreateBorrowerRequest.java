package com.prestalab.prestamos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateBorrowerRequest(
        @NotBlank(message = "El código del prestatario es obligatorio")
        @Size(max = 50, message = "El código no puede superar 50 caracteres")
        String code,

        @NotBlank(message = "El nombre completo es obligatorio")
        @Size(max = 150, message = "El nombre completo no puede superar 150 caracteres")
        String fullName,

        @NotNull(message = "El tipo de prestatario es obligatorio")
        Borrower.Type type
) {
}
