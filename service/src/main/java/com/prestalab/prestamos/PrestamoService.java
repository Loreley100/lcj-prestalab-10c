package com.prestalab.prestamos;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PrestamoService {

    private final PrestamoRepository repository;

    public PrestamoService(PrestamoRepository repository) {
        this.repository = repository;
    }

    private void requireAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AuthenticationException("Se requiere autenticación") {
            };
        }
    }

    public List<Prestamo> listar() {
        requireAuthenticated();
        return repository.findAll().stream()
                .sorted(Comparator.comparing(Prestamo::getId))
                .collect(Collectors.toList());
    }

    @Transactional
    public Prestamo crear(PrestamoRequest request) {
        requireAuthenticated();
        Prestamo prestamo = new Prestamo(
                request.getEquipo().trim(),
                request.getResponsable().trim()
        );
        return repository.save(prestamo);
    }

    @Transactional
    public Prestamo devolver(Long id) {
        requireAuthenticated();
        Prestamo prestamo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Préstamo no encontrado"));
        if (!"DEVUELTO".equals(prestamo.getEstado())) {
            prestamo.setEstado("DEVUELTO");
            prestamo = repository.save(prestamo);
        }
        return prestamo;
    }
}
