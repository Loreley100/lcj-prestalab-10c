package com.prestalab.prestamos;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class PrestamoService {

    private final PrestamoRepository repository;

    public PrestamoService(PrestamoRepository repository) {
        this.repository = repository;
    }

    public List<Prestamo> listar() {
        return repository.findAll();
    }

    public Prestamo crear(PrestamoRequest request) {
        Prestamo prestamo = new Prestamo(
                request.getEquipo().trim(),
                request.getResponsable().trim()
        );
        return repository.save(prestamo);
    }

    public Prestamo devolver(Long id) {
        Prestamo prestamo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prestamo no encontrado"));
        if (!"DEVUELTO".equals(prestamo.getEstado())) {
            prestamo.setEstado("DEVUELTO");
            prestamo = repository.save(prestamo);
        }
        return prestamo;
    }
}