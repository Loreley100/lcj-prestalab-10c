package com.prestalab.prestamos;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    private void requireSuperadmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AuthenticationException("Se requiere autenticación") {
            };
        }
        boolean esSuperadmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        if (!esSuperadmin) {
            throw new AccessDeniedException("Se requiere rol SUPER_ADMIN");
        }
    }

    public List<UserResponse> listar() {
        requireSuperadmin();
        return usuarioRepository.findAll().stream()
                .sorted(Comparator.comparing(Usuario::getId))
                .map(UserResponse::from)
                .toList();
    }

    public UserResponse obtener(Long id) {
        requireSuperadmin();
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        return UserResponse.from(usuario);
    }

    @Transactional
    public UserResponse crear(CreateUserRequest request) {
        requireSuperadmin();
        String username = normalizarUsername(request.username());

        if (usuarioRepository.existsByUsername(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese nombre");
        }

        Usuario usuario = new Usuario(
                username,
                passwordEncoder.encode(request.password()),
                request.role()
        );
        usuario = usuarioRepository.saveAndFlush(usuario);
        return UserResponse.from(usuario);
    }

    @Transactional
    public UserResponse actualizar(Long id, UpdateUserRequest request) {
        requireSuperadmin();

        // Serializa las operaciones que pueden afectar al conjunto de SUPER_ADMIN activos.
        List<Usuario> adminsActivos = usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN);
        Usuario objetivo = usuarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));

        boolean cambiaRol = request.role() != null && request.role() != objetivo.getRol();
        if (cambiaRol
                && objetivo.isActivo()
                && objetivo.getRol() == Usuario.Rol.SUPER_ADMIN
                && adminsActivos.size() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede degradar al último SUPER_ADMIN activo");
        }

        if (request.username() != null) {
            String username = normalizarUsername(request.username());
            if (!username.equals(objetivo.getUsername())
                    && usuarioRepository.existsByUsernameAndIdNot(username, id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese nombre");
            }
            objetivo.setUsername(username);
        }

        if (request.role() != null) {
            objetivo.setRol(request.role());
        }

        if (request.password() != null && !request.password().isBlank()) {
            objetivo.setPassword(passwordEncoder.encode(request.password()));
        }

        objetivo = usuarioRepository.saveAndFlush(objetivo);
        return UserResponse.from(objetivo);
    }

    @Transactional
    public UserResponse cambiarEstado(Long id, UpdateUserStatusRequest request) {
        requireSuperadmin();

        List<Usuario> adminsActivos = usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN);
        Usuario objetivo = usuarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));

        if (objetivo.isActivo()
                && objetivo.getRol() == Usuario.Rol.SUPER_ADMIN
                && !request.active()
                && adminsActivos.size() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede desactivar al último SUPER_ADMIN activo");
        }

        objetivo.setActivo(request.active());
        objetivo = usuarioRepository.saveAndFlush(objetivo);
        return UserResponse.from(objetivo);
    }

    private String normalizarUsername(String username) {
        String limpio = username == null ? "" : username.trim();
        if (limpio.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre de usuario es obligatorio");
        }
        return limpio;
    }
}
