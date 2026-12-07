package com.prestalab.prestamos;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ApiErrorResponse(String code, String message, List<FieldErrorResponse> fieldErrors) {

    public static ApiErrorResponse of(String code, String message) {
        return new ApiErrorResponse(code, message, null);
    }

    public static ApiErrorResponse withFields(String code, String message, List<FieldErrorResponse> fieldErrors) {
        return new ApiErrorResponse(code, message, fieldErrors);
    }

    public record FieldErrorResponse(String field, String message) {
    }
}
