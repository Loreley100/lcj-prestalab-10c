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
public class EquipoService {

    private final EquipoRepository equipoRepository;
    private final CategoriaRepository categoriaRepository;
    private final PrestamoRepository prestamoRepository;

    public EquipoService(EquipoRepository equipoRepository,
                         CategoriaRepository categoriaRepository,
                         PrestamoRepository prestamoRepository) {
        this.equipoRepository = equipoRepository;
        this.categoriaRepository = categoriaRepository;
        this.prestamoRepository = prestamoRepository;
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

    public List<EquipoResponse> listar() {
        requireAuthenticated();
        return equipoRepository.findAll().stream()
                .sorted(Comparator.comparing(Equipo::getId))
                .map(EquipoResponse::new)
                .collect(Collectors.toList());
    }

    public EquipoResponse obtener(Long id) {
        requireAuthenticated();
        Equipo equipo = equipoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));
        return new EquipoResponse(equipo);
    }

    @Transactional
    public EquipoResponse crear(EquipoRequest request) {
        requireSuperadmin();

        String codigo = request.getCodigoInventario().trim();
        String nombre = request.getNombre().trim();

        if (equipoRepository.existsByCodigoInventario(codigo)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe un equipo con ese código de inventario");
        }

        Categoria categoria = categoriaActiva(request.getCategoriaId());

        Equipo equipo = new Equipo(codigo, nombre, categoria);
        equipo = equipoRepository.save(equipo);
        return new EquipoResponse(equipo);
    }

    @Transactional
    public EquipoResponse actualizar(Long id, EquipoRequest request) {
        requireSuperadmin();

        Equipo equipo = equipoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));

        String codigo = request.getCodigoInventario().trim();
        String nombre = request.getNombre().trim();

        if (!equipo.getCodigoInventario().equals(codigo)
                && equipoRepository.existsByCodigoInventarioAndIdNot(codigo, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe un equipo con ese código de inventario");
        }

        Categoria categoria = categoriaActiva(request.getCategoriaId());

        equipo.setCodigoInventario(codigo);
        equipo.setNombre(nombre);
        equipo.setCategoria(categoria);
        equipo = equipoRepository.save(equipo);
        return new EquipoResponse(equipo);
    }

    @Transactional
    public void darDeBaja(Long id) {
        requireSuperadmin();

        Equipo equipo = equipoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));

        if (!equipo.isActivo()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El equipo ya está dado de baja");
        }

        // Solo bloquea un préstamo realmente enlazado a esta unidad fisica.
        // Los prestamos historicos sin equipo_id no se atribuyen por nombre:
        // un mismo texto ("Proyector A") no prueba que sea esta unidad concreta.
        boolean prestamoActivo = prestamoRepository.existsByEquipoRefIdAndEstado(equipo.getId(), "PRESTADO");
        if (prestamoActivo) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede dar de baja el equipo porque tiene un préstamo activo. Devuélvalo primero.");
        }

        equipo.setActivo(false);
        equipo.setFechaBaja(LocalDateTime.now());
        equipoRepository.save(equipo);
    }

    private Categoria categoriaActiva(Long categoriaId) {
        Categoria categoria = categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
        if (!categoria.isActivo()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La categoría seleccionada está dada de baja");
        }
        return categoria;
    }
}
