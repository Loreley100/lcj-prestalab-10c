package com.prestalab.prestamos;

public record BorrowerResponse(Long id, String code, String fullName, String type, boolean active) {

    public static BorrowerResponse from(Borrower borrower) {
        return new BorrowerResponse(
                borrower.getId(),
                borrower.getCode(),
                borrower.getFullName(),
                borrower.getType().name(),
                borrower.isActive()
        );
    }
}
