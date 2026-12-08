package com.prestalab.prestamos;

import com.prestalab.prestamos.integration.InventLabClient;
import com.prestalab.prestamos.integration.InventLabEquipmentResponse;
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
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PrestamoService {

    static final String BLOQUEO_HISTORICOS_SIN_RECONCILIAR =
            "No se pueden registrar nuevas altas: existen préstamos activos históricos sin referencia externa reconciliada. "
                    + "Reconcílialos (devolución legítima o asignación manual de referencia externa) antes de continuar.";

    private final PrestamoRepository repository;
    private final EquipoRepository equipoRepository;
    private final BorrowerRepository borrowerRepository;
    private final InventLabClient inventLabClient;

    public PrestamoService(PrestamoRepository repository,
                            EquipoRepository equipoRepository,
                            BorrowerRepository borrowerRepository,
                            InventLabClient inventLabClient) {
        this.repository = repository;
        this.equipoRepository = equipoRepository;
        this.borrowerRepository = borrowerRepository;
        this.inventLabClient = inventLabClient;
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
        requireOperador();
        return repository.findAll().stream()
                .sorted(Comparator.comparing(Prestamo::getId))
                .map(PrestamoResponse::new)
                .collect(Collectors.toList());
    }

    /**
     * Opciones para el selector de equipos: equipos que el proveedor reporta como
     * disponibles y que ademas no tienen un prestamo activo registrado en PrestaLab.
     * InventLab no cambia el estado del equipo al registrar el prestamo local, por
     * eso la exclusion de equipos prestados se resuelve aqui y no solo en el cliente.
     */
    public List<InventLabEquipmentResponse> listarEquiposDisponibles(String status) {
        List<InventLabEquipmentResponse> disponibles = inventLabClient.listarDisponibles();
        Set<Long> prestados = new HashSet<>(repository.findEquipmentIdsByStatus("ACTIVE"));
        return disponibles.stream()
                .filter(equipo -> !prestados.contains(equipo.id()))
                .filter(equipo -> status == null || "AVAILABLE".equals(status) || status.equals(equipo.status()))
                .toList();
    }

    public PrestamoResponse obtener(Long id) {
        requireOperador();
        return new PrestamoResponse(buscar(id));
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
    public PrestamoResponse crear(CreateLoanRequest request) {
        requireOperador();

        // Bloqueo técnico no desactivable: no se permiten altas nuevas mientras existan
        // préstamos activos históricos sin referencia externa reconciliada.
        if (repository.existsByStatusAndEquipmentIdIsNull("ACTIVE")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, BLOQUEO_HISTORICOS_SIN_RECONCILIAR);
        }

        if (request.getBorrowerId() == null || request.getEquipmentId() == null || request.getDueAt() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El prestatario, el equipo y la fecha de vencimiento son obligatorios");
        }

        Borrower borrower = borrowerRepository.findById(request.getBorrowerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prestatario no encontrado"));

        if (!borrower.isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El prestatario está inactivo y no puede recibir préstamos");
        }

        LocalDateTime dueAt = request.getDueAt();
        if (dueAt.isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La fecha de vencimiento debe ser posterior a la fecha actual");
        }

        // Consulta real al proveedor antes de abrir la transaccion local.
        InventLabEquipmentResponse equipo = inventLabClient.consultarEquipo(request.getEquipmentId());
        if (equipo == null || !"AVAILABLE".equals(equipo.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El equipo no está disponible en este momento");
        }

        if (repository.existsByEquipmentIdAndStatus(request.getEquipmentId(), "ACTIVE")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El equipo ya tiene un préstamo activo");
        }

        String usuario = requireAuthenticated().getName();
        Prestamo prestamo = new Prestamo();
        prestamo.setEquipo(equipo.name());
        prestamo.setResponsable(borrower.getFullName());
        prestamo.setEstado("PRESTADO");
        prestamo.setStatus("ACTIVE");
        prestamo.setBorrowerRef(borrower);
        prestamo.setEquipmentId(request.getEquipmentId());
        prestamo.setEquipmentCode(equipo.code());
        prestamo.setEquipmentName(equipo.name());
        prestamo.setIssuedAt(LocalDateTime.now(ZoneOffset.UTC));
        prestamo.setDueAt(dueAt);
        prestamo.setCreatedBy(usuario);
        prestamo = repository.saveAndFlush(prestamo);
        return new PrestamoResponse(prestamo);
    }

    @Transactional
    public PrestamoResponse devolver(Long id) {
        requireOperador();

        Prestamo prestamo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Préstamo no encontrado"));

        if ("RETURNED".equals(prestamo.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El préstamo ya fue devuelto");
        }

        prestamo.setEstado("DEVUELTO");
        prestamo.setStatus("RETURNED");
        prestamo.setReturnedAt(LocalDateTime.now(ZoneOffset.UTC));
        prestamo = repository.saveAndFlush(prestamo);
        return new PrestamoResponse(prestamo);
    }

    private Prestamo buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Préstamo no encontrado"));
    }
}
