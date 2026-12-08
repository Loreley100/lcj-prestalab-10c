package com.prestalab.prestamos;

import com.prestalab.prestamos.integration.InventLabClient;
import com.prestalab.prestamos.integration.InventLabEquipmentResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PrestamoServiceTest {

    @Mock
    private PrestamoRepository repository;

    @Mock
    private EquipoRepository equipoRepository;

    @Mock
    private BorrowerRepository borrowerRepository;

    @Mock
    private InventLabClient inventLabClient;

    private PrestamoService service;

    @BeforeEach
    void setUp() {
        service = new PrestamoService(repository, equipoRepository, borrowerRepository, inventLabClient);
        autenticar("ROLE_SUPER_ADMIN");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void creaLoanConEquipoDisponibleGuardaActivo() {
        Borrower borrower = borrower(1L, "EST-001", "Ana Perez");
        when(borrowerRepository.findById(1L)).thenReturn(Optional.of(borrower));
        when(inventLabClient.consultarEquipo(42L))
                .thenReturn(new InventLabEquipmentResponse(42L, "EQ-001", "Multímetro digital", "Electrónica", "Lab A", "AVAILABLE"));
        when(repository.existsByEquipmentIdAndStatus(42L, "ACTIVE")).thenReturn(false);
        when(repository.saveAndFlush(any(Prestamo.class))).thenAnswer(invocation -> {
            Prestamo prestamo = invocation.getArgument(0);
            ReflectionTestUtils.setField(prestamo, "id", 10L);
            return prestamo;
        });

        PrestamoResponse response = service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7)));

        assertThat(response.getId()).isEqualTo(10L);
        assertThat(response.getBorrowerId()).isEqualTo(1L);
        assertThat(response.getEquipmentId()).isEqualTo(42L);
        assertThat(response.getEquipmentCode()).isEqualTo("EQ-001");
        assertThat(response.getEquipmentName()).isEqualTo("Multímetro digital");
        assertThat(response.getStatus()).isEqualTo("ACTIVE");
        assertThat(response.getDueAt()).isNotNull();
        verify(repository).saveAndFlush(any(Prestamo.class));
    }

    @Test
    void creaLoanRechazaPrestatarioInactivoSinConsultarProveedor() {
        when(borrowerRepository.findById(1L))
                .thenReturn(Optional.of(borrower(1L, "EST-001", "Ana Perez", false)));

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        verify(inventLabClient, never()).consultarEquipo(anyLong());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void creaLoanRechazaEquipoNoDisponibleDelProveedor() {
        when(borrowerRepository.findById(1L))
                .thenReturn(Optional.of(borrower(1L, "EST-001", "Ana Perez", true)));
        when(inventLabClient.consultarEquipo(42L))
                .thenReturn(new InventLabEquipmentResponse(42L, "EQ-001", "Multímetro digital", "Electrónica", "Lab A", "LOANED"));

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void creaLoanRechazaEquipoInexistenteDelProveedor() {
        when(borrowerRepository.findById(1L))
                .thenReturn(Optional.of(borrower(1L, "EST-001", "Ana Perez", true)));
        when(inventLabClient.consultarEquipo(99L))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "El equipo no existe en el proveedor de InventLab"));

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 99L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void creaLoanRechazaCuandoProveedorNoDisponible() {
        when(borrowerRepository.findById(1L))
                .thenReturn(Optional.of(borrower(1L, "EST-001", "Ana Perez", true)));
        when(inventLabClient.consultarEquipo(42L))
                .thenThrow(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "El proveedor de InventLab no está disponible"));

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void creaLoanRechazaDuplicadoActivo() {
        when(borrowerRepository.findById(1L))
                .thenReturn(Optional.of(borrower(1L, "EST-001", "Ana Perez", true)));
        when(inventLabClient.consultarEquipo(42L))
                .thenReturn(new InventLabEquipmentResponse(42L, "EQ-001", "Multímetro digital", "Electrónica", "Lab A", "AVAILABLE"));
        when(repository.existsByEquipmentIdAndStatus(42L, "ACTIVE")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void devuelvePrimeraVezMarcaDevuelto() {
        Prestamo prestamo = prestamo(5L, "PRESTADO", "ACTIVE");
        when(repository.findById(5L)).thenReturn(Optional.of(prestamo));
        when(repository.saveAndFlush(prestamo)).thenReturn(prestamo);

        PrestamoResponse response = service.devolver(5L);

        assertThat(response.getStatus()).isEqualTo("RETURNED");
        assertThat(response.getEstado()).isEqualTo("DEVUELTO");
        assertThat(response.getReturnedAt()).isNotNull();
        assertThat(prestamo.getReturnedAt()).isNotNull();
    }

    @Test
    void devuelveRepetidaConflicta() {
        Prestamo prestamo = prestamo(5L, "RETURNED", "RETURNED");
        when(repository.findById(5L)).thenReturn(Optional.of(prestamo));

        assertThatThrownBy(() -> service.devolver(5L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void devuelveInexistenteDevuelve404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.devolver(99L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void creaLoanBloqueaCuandoExistenHistoricosActivosSinReconciliar() {
        when(repository.existsByStatusAndEquipmentIdIsNull("ACTIVE")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7))))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(rse.getReason()).contains("préstamos activos históricos");
                    assertThat(rse.getReason()).contains("referencia externa reconciliada");
                });

        verify(borrowerRepository, never()).findById(anyLong());
        verify(inventLabClient, never()).consultarEquipo(anyLong());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void devolucionLegitimaSigueDisponibleAunqueExistanHistoricosSinReconciliar() {
        // El bloqueo aplica solo a nuevas altas; la devolución no debe consultar ese bloqueo.
        Prestamo historicoActivo = prestamo(2L, "PRESTADO", "ACTIVE");
        historicoActivo.setEquipmentId(null);
        when(repository.findById(2L)).thenReturn(Optional.of(historicoActivo));
        when(repository.saveAndFlush(historicoActivo)).thenReturn(historicoActivo);

        PrestamoResponse response = service.devolver(2L);

        assertThat(response.getStatus()).isEqualTo("RETURNED");
        assertThat(response.getEstado()).isEqualTo("DEVUELTO");
        assertThat(response.getReturnedAt()).isNotNull();
        verify(repository, never()).existsByStatusAndEquipmentIdIsNull("ACTIVE");
    }

    @Test
    void equipmentOptionsExcluyeEquiposConPrestamoActivoLocal() {
        when(inventLabClient.listarDisponibles()).thenReturn(List.of(
                new InventLabEquipmentResponse(42L, "EQ-001", "Multímetro", "Electrónica", "Lab A", "AVAILABLE"),
                new InventLabEquipmentResponse(7L, "EQ-007", "Osciloscopio", "Electrónica", "Lab A", "AVAILABLE")));
        when(repository.findEquipmentIdsByStatus("ACTIVE")).thenReturn(List.of(42L));

        List<InventLabEquipmentResponse> opciones = service.listarEquiposDisponibles(null);

        assertThat(opciones).extracting(InventLabEquipmentResponse::id).containsExactly(7L);
    }

    @Test
    void equipmentOptionsReapareceCuandoElPrestamoYaNoEstaActivo() {
        when(inventLabClient.listarDisponibles()).thenReturn(List.of(
                new InventLabEquipmentResponse(42L, "EQ-001", "Multímetro", "Electrónica", "Lab A", "AVAILABLE")));
        when(repository.findEquipmentIdsByStatus("ACTIVE")).thenReturn(List.of());

        List<InventLabEquipmentResponse> opciones = service.listarEquiposDisponibles("AVAILABLE");

        assertThat(opciones).extracting(InventLabEquipmentResponse::id).containsExactly(42L);
    }

    @Test
    void creaLoanPermiteAltaCuandoNoHayHistoricosPendientes() {        when(repository.existsByStatusAndEquipmentIdIsNull("ACTIVE")).thenReturn(false);
        Borrower borrower = borrower(1L, "EST-001", "Ana Perez");
        when(borrowerRepository.findById(1L)).thenReturn(Optional.of(borrower));
        when(inventLabClient.consultarEquipo(42L))
                .thenReturn(new InventLabEquipmentResponse(42L, "EQ-001", "Multimetro digital", "Electronica", "Lab A", "AVAILABLE"));
        when(repository.existsByEquipmentIdAndStatus(42L, "ACTIVE")).thenReturn(false);
        when(repository.saveAndFlush(any(Prestamo.class))).thenAnswer(invocation -> {
            Prestamo prestamo = invocation.getArgument(0);
            ReflectionTestUtils.setField(prestamo, "id", 11L);
            return prestamo;
        });

        PrestamoResponse response = service.crear(new CreateLoanRequest(1L, 42L, LocalDateTime.now(ZoneOffset.UTC).plusDays(7)));

        assertThat(response.getId()).isEqualTo(11L);
        assertThat(response.getStatus()).isEqualTo("ACTIVE");
        verify(repository).existsByStatusAndEquipmentIdIsNull("ACTIVE");
        verify(repository).saveAndFlush(any(Prestamo.class));
    }

    private Borrower borrower(Long id, String code, String fullName) {
        return borrower(id, code, fullName, Borrower.Type.STUDENT, true);
    }

    private Borrower borrower(Long id, String code, String fullName, boolean active) {
        return borrower(id, code, fullName, Borrower.Type.STUDENT, active);
    }

    private Borrower borrower(Long id, String code, String fullName, Borrower.Type type, boolean active) {
        Borrower borrower = new Borrower(code, fullName, type, active);
        ReflectionTestUtils.setField(borrower, "id", id);
        return borrower;
    }

    private Prestamo prestamo(Long id, String estado, String status) {
        Prestamo prestamo = new Prestamo();
        ReflectionTestUtils.setField(prestamo, "id", id);
        prestamo.setEstado(estado);
        prestamo.setStatus(status);
        prestamo.setEquipo("Proyector A");
        prestamo.setResponsable("Ana Perez");
        prestamo.setCreatedBy("superadmin");
        prestamo.setIssuedAt(LocalDateTime.now(ZoneOffset.UTC));
        prestamo.setDueAt(LocalDateTime.now(ZoneOffset.UTC).plusDays(7));
        return prestamo;
    }

    private void autenticar(String rol) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "usuario", null, java.util.List.of(new SimpleGrantedAuthority(rol))));
    }
}
