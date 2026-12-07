package com.prestalab.prestamos;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PrestamoService {

    private final PrestamoRepository repository;
    private final EquipoRepository equipoRepository;

    public PrestamoService(PrestamoRepository repository, EquipoRepository equipoRepository) {
        this.repository = repository;
        this.equipoRepository = equipoRepository;
    }

    private Authentication requireAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AuthenticationException("Se requiere autenticación") {
            };
        }
        return auth;
    }

    private void requireOperador() {
        Authentication auth = requireAuthenticated();
        boolean puedeOperar = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ENCARGADO")
                        || a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        if (!puedeOperar) {
            throw new AccessDeniedException("El usuario no puede operar préstamos");
        }
    }

    public List<PrestamoResponse> listar() {
        requireAuthenticated();
        return repository.findAll().stream()
                .sorted(Comparator.comparing(Prestamo::getId))
                .map(PrestamoResponse::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public PrestamoResponse crear(PrestamoRequest request) {
        requireOperador();

        String responsable = request.getResponsable().trim();
        if (responsable.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La persona responsable es obligatoria");
        }

        // Bloqueo de la fila del equipo: las altas simultáneas del mismo equipo
        // se serializan y la segunda ya ve el préstamo activo de la primera.
        Equipo equipo = equipoRepository.findByIdForUpdate(request.getEquipoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));

        if (!equipo.isActivo()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El equipo está dado de baja y no se puede prestar");
        }

        if (repository.existsByEquipoRefIdAndEstado(equipo.getId(), "PRESTADO")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El equipo ya tiene un préstamo activo");
        }

        String usuario = requireAuthenticated().getName();
        Prestamo prestamo = new Prestamo(equipo, responsable, usuario);
        prestamo = repository.saveAndFlush(prestamo);
        return new PrestamoResponse(prestamo);
    }

    @Transactional
    public PrestamoResponse devolver(Long id) {
        requireOperador();

        Prestamo prestamo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Préstamo no encontrado"));

        // Idempotente: repetir la devolución deja el préstamo en DEVUELTO.
        if (!"DEVUELTO".equals(prestamo.getEstado())) {
            prestamo.setEstado("DEVUELTO");
            prestamo.setStatus("RETURNED");
            prestamo.setReturnedAt(LocalDateTime.now(ZoneOffset.UTC));
            prestamo = repository.saveAndFlush(prestamo);
        }
        return new PrestamoResponse(prestamo);
    }
}
