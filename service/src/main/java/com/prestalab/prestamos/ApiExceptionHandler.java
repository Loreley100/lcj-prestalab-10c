package com.prestalab.prestamos;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.List;

@RestControllerAdvice
public class ApiExceptionHandler {

    private ResponseEntity<ApiErrorResponse> respuesta(HttpStatusCode estado,
                                                       String code,
                                                       String mensaje) {
        return ResponseEntity.status(estado).body(ApiErrorResponse.of(code, mensaje));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> manejarValidacion(MethodArgumentNotValidException ex) {
        List<ApiErrorResponse.FieldErrorResponse> fields = ex.getBindingResult().getFieldErrors().stream()
                .map(this::campo)
                .toList();
        String mensaje = fields.isEmpty() ? "Revisa los datos ingresados." : fields.get(0).message();
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.withFields("VALIDATION_ERROR", mensaje, fields));
    }

    private ApiErrorResponse.FieldErrorResponse campo(FieldError error) {
        return new ApiErrorResponse.FieldErrorResponse(error.getField(), error.getDefaultMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> manejarCuerpoIlegible(HttpMessageNotReadableException ex) {
        return respuesta(HttpStatus.BAD_REQUEST, "BAD_REQUEST",
                "El cuerpo de la solicitud no es válido.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> manejarConflictoDeDatos(DataIntegrityViolationException ex) {
        return respuesta(HttpStatus.CONFLICT, "CONFLICT",
                "Ya existe un registro con esos datos o la operación no está permitida.");
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<ApiErrorResponse> manejarConflictoDeBloqueo(PessimisticLockingFailureException ex) {
        // Dos operaciones simultáneas pueden chocar al bloquear filas; la transacción
        // perdedora se revierte y se informa como conflicto para que el cliente reintente.
        return respuesta(HttpStatus.CONFLICT, "CONFLICT",
                "La operación coincidió con otra modificación. Vuelve a intentarlo.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> manejarEstado(ResponseStatusException ex) {
        String mensaje = ex.getReason();
        if (mensaje == null || mensaje.isBlank()) {
            mensaje = "No se pudo completar la operación.";
        }
        String code = switch (ex.getStatusCode().value()) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHORIZED";
            case 403 -> "FORBIDDEN";
            case 404 -> "NOT_FOUND";
            case 409 -> "CONFLICT";
            default -> "ERROR";
        };
        return respuesta(ex.getStatusCode(), code, mensaje);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> manejarAccesoDenegado(AccessDeniedException ex) {
        return respuesta(HttpStatus.FORBIDDEN, "FORBIDDEN",
                "No tienes permiso para realizar esta acción.");
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> manejarNoAutenticado(AuthenticationException ex) {
        return respuesta(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                "Se requiere autenticación.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> manejarNoEncontrado(NoResourceFoundException ex) {
        return respuesta(HttpStatus.NOT_FOUND, "NOT_FOUND",
                "El recurso solicitado no existe.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> manejarMetodoNoSoportado(HttpRequestMethodNotSupportedException ex) {
        return respuesta(HttpStatus.METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED",
                "El método HTTP no está permitido para este recurso.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> manejarErrorInesperado(Exception ex) {
        return respuesta(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "No se pudo completar la operación.");
    }
}
