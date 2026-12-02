package com.prestalab.prestamos;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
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

/**
 * Traduce los errores de la API a mensajes claros en español y a los códigos
 * HTTP correctos (400 validación, 401 sin sesión, 403 sin permiso, 404, 409).
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    private ResponseEntity<Map<String, Object>> respuesta(HttpStatusCode estado,
                                                          String error,
                                                          String mensaje) {
        Map<String, Object> cuerpo = new LinkedHashMap<>();
        cuerpo.put("error", error);
        cuerpo.put("message", mensaje);
        return ResponseEntity.status(estado).body(cuerpo);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> manejarValidacion(MethodArgumentNotValidException ex) {
        String mensaje = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .distinct()
                .collect(Collectors.joining(". "));
        if (mensaje.isBlank()) {
            mensaje = "Revisa los datos ingresados.";
        }
        return respuesta(HttpStatus.BAD_REQUEST, "Datos inválidos", mensaje);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> manejarCuerpoIlegible(HttpMessageNotReadableException ex) {
        return respuesta(HttpStatus.BAD_REQUEST, "Datos inválidos",
                "El cuerpo de la solicitud no es válido.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> manejarConflictoDeDatos(DataIntegrityViolationException ex) {
        return respuesta(HttpStatus.CONFLICT, "Conflicto",
                "Ya existe un registro con esos datos o la operación no está permitida.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> manejarEstado(ResponseStatusException ex) {
        String mensaje = ex.getReason();
        if (mensaje == null || mensaje.isBlank()) {
            mensaje = "No se pudo completar la operación.";
        }
        String error = switch (ex.getStatusCode().value()) {
            case 400 -> "Datos inválidos";
            case 401 -> "No autorizado";
            case 403 -> "Prohibido";
            case 404 -> "No encontrado";
            case 409 -> "Conflicto";
            default -> "Error";
        };
        return respuesta(ex.getStatusCode(), error, mensaje);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> manejarAccesoDenegado(AccessDeniedException ex) {
        return respuesta(HttpStatus.FORBIDDEN, "Prohibido",
                "No tienes permiso para realizar esta acción.");
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, Object>> manejarNoAutenticado(AuthenticationException ex) {
        return respuesta(HttpStatus.UNAUTHORIZED, "No autorizado",
                "Se requiere autenticación.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> manejarNoEncontrado(NoResourceFoundException ex) {
        return respuesta(HttpStatus.NOT_FOUND, "No encontrado",
                "El recurso solicitado no existe.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, Object>> manejarMetodoNoSoportado(HttpRequestMethodNotSupportedException ex) {
        return respuesta(HttpStatus.METHOD_NOT_ALLOWED, "Método no permitido",
                "El método HTTP no está permitido para este recurso.");
    }
}
