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
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;
    private final EquipoRepository equipoRepository;

    public CategoriaService(CategoriaRepository categoriaRepository, EquipoRepository equipoRepository) {
        this.categoriaRepository = categoriaRepository;
        this.equipoRepository = equipoRepository;
    }

    private void requireAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AuthenticationException("Se requiere autenticación") {
            };
        }
    }

    private void requireSuperadmin() {
        requireAuthenticated();
        boolean isSuperadmin = SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        if (!isSuperadmin) {
            throw new AccessDeniedException("Se requiere rol SUPER_ADMIN");
        }
    }

    public List<CategoriaResponse> listar() {
        requireAuthenticated();
        return categoriaRepository.findAll().stream()
                .sorted(Comparator.comparing(Categoria::getId))
                .map(CategoriaResponse::new)
                .collect(Collectors.toList());
    }

    public CategoriaResponse obtener(Long id) {
        requireAuthenticated();
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
        return new CategoriaResponse(categoria);
    }

    @Transactional
    public CategoriaResponse crear(CategoriaRequest request) {
        requireSuperadmin();
        String nombre = request.getNombre().trim();
        if (categoriaRepository.existsByNombre(nombre)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe una categoría con ese nombre");
        }
        Categoria categoria = new Categoria(nombre);
        categoria = categoriaRepository.save(categoria);
        return new CategoriaResponse(categoria);
    }

    @Transactional
    public CategoriaResponse actualizar(Long id, CategoriaRequest request) {
        requireSuperadmin();
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));

        String nombre = request.getNombre().trim();
        if (!categoria.getNombre().equals(nombre)
                && categoriaRepository.existsByNombreAndIdNot(nombre, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe una categoría con ese nombre");
        }

        categoria.setNombre(nombre);
        categoria = categoriaRepository.save(categoria);
        return new CategoriaResponse(categoria);
    }

    @Transactional
    public void darDeBaja(Long id) {
        requireSuperadmin();
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));

        if (!categoria.isActivo()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La categoría ya está dada de baja");
        }

        long equiposActivos = equipoRepository.countByCategoriaIdAndActivoTrue(id);
        if (equiposActivos > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede dar de baja la categoría porque tiene equipos activos. "
                            + "Asigne o dé de baja esos equipos primero.");
        }

        categoria.setActivo(false);
        categoria.setFechaBaja(LocalDateTime.now());
        categoriaRepository.save(categoria);
    }
}
