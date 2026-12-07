package com.prestalab.prestamos;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class BorrowerService {

    private final BorrowerRepository repository;

    public BorrowerService(BorrowerRepository repository) {
        this.repository = repository;
    }

    private Authentication requireAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new AuthenticationException("Se requiere autenticación") {
            };
        }
        return auth;
    }

    private void requireSuperadmin() {
        Authentication auth = requireAuthenticated();
        boolean esSuperadmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        if (!esSuperadmin) {
            throw new AccessDeniedException("Se requiere rol SUPER_ADMIN");
        }
    }

    public List<BorrowerResponse> listar() {
        requireAuthenticated();
        return repository.findAll().stream()
                .sorted(Comparator.comparing(Borrower::getId))
                .map(BorrowerResponse::from)
                .toList();
    }

    public BorrowerResponse obtener(Long id) {
        requireAuthenticated();
        return BorrowerResponse.from(buscar(id));
    }

    @Transactional
    public BorrowerResponse crear(CreateBorrowerRequest request) {
        requireSuperadmin();
        String code = normalizarCode(request.code());

        if (repository.existsByCode(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe un prestatario con ese código");
        }

        Borrower borrower = new Borrower(code, normalizarNombre(request.fullName()), request.type());
        borrower = repository.saveAndFlush(borrower);
        return BorrowerResponse.from(borrower);
    }

    @Transactional
    public BorrowerResponse actualizar(Long id, UpdateBorrowerRequest request) {
        requireSuperadmin();
        Borrower borrower = buscar(id);

        if (request.code() != null) {
            String code = normalizarCode(request.code());
            if (!code.equals(borrower.getCode()) && repository.existsByCodeAndIdNot(code, id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Ya existe un prestatario con ese código");
            }
            borrower.setCode(code);
        }

        if (request.fullName() != null) {
            borrower.setFullName(normalizarNombre(request.fullName()));
        }

        if (request.type() != null) {
            borrower.setType(request.type());
        }

        borrower = repository.saveAndFlush(borrower);
        return BorrowerResponse.from(borrower);
    }

    @Transactional
    public void eliminar(Long id) {
        requireSuperadmin();
        Borrower borrower = buscar(id);
        if (borrower.isActive()) {
            borrower.setActive(false);
            repository.saveAndFlush(borrower);
        }
    }

    private Borrower buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Prestatario no encontrado"));
    }

    private String normalizarCode(String code) {
        String limpio = code == null ? "" : code.trim();
        if (limpio.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El código del prestatario es obligatorio");
        }
        return limpio;
    }

    private String normalizarNombre(String fullName) {
        String limpio = fullName == null ? "" : fullName.trim();
        if (limpio.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El nombre completo es obligatorio");
        }
        return limpio;
    }
}
