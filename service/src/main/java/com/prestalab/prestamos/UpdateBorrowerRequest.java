package com.prestalab.prestamos;

import jakarta.validation.constraints.Size;

public record UpdateBorrowerRequest(
        @Size(min = 1, max = 50, message = "El código debe tener entre 1 y 50 caracteres")
        String code,

        @Size(min = 1, max = 150, message = "El nombre completo debe tener entre 1 y 150 caracteres")
        String fullName,

        Borrower.Type type
) {
}
