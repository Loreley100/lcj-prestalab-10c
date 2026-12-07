package com.prestalab.prestamos;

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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BorrowerServiceTest {

    @Mock
    private BorrowerRepository repository;

    private BorrowerService service;

    @BeforeEach
    void setUp() {
        service = new BorrowerService(repository);
        autenticar("ROLE_SUPER_ADMIN");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void creaPrestatarioYNormalizaCampos() {
        when(repository.existsByCode("EST-001")).thenReturn(false);
        when(repository.saveAndFlush(any(Borrower.class))).thenAnswer(invocation -> {
            Borrower borrower = invocation.getArgument(0);
            ReflectionTestUtils.setField(borrower, "id", 1L);
            return borrower;
        });

        BorrowerResponse response = service.crear(
                new CreateBorrowerRequest("  EST-001  ", "  Ana Perez  ", Borrower.Type.STUDENT));

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.code()).isEqualTo("EST-001");
        assertThat(response.fullName()).isEqualTo("Ana Perez");
        assertThat(response.type()).isEqualTo("STUDENT");
        assertThat(response.active()).isTrue();
    }

    @Test
    void rechazaCodigoDuplicadoAlCrear() {
        when(repository.existsByCode("EST-001")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(
                new CreateBorrowerRequest("EST-001", "Ana Perez", Borrower.Type.STUDENT)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void actualizaPrestatarioExistente() {
        Borrower borrower = borrower(7L, "DOC-100", "Luis Soto", Borrower.Type.TEACHER, true);
        when(repository.findById(7L)).thenReturn(Optional.of(borrower));
        when(repository.existsByCodeAndIdNot("DOC-101", 7L)).thenReturn(false);
        when(repository.saveAndFlush(borrower)).thenReturn(borrower);

        BorrowerResponse response = service.actualizar(7L,
                new UpdateBorrowerRequest(" DOC-101 ", "Luis Soto R.", Borrower.Type.TEACHER));

        assertThat(response.code()).isEqualTo("DOC-101");
        assertThat(response.fullName()).isEqualTo("Luis Soto R.");
        assertThat(response.active()).isTrue();
    }

    @Test
    void rechazaCodigoDuplicadoAlActualizar() {
        Borrower borrower = borrower(7L, "DOC-100", "Luis Soto", Borrower.Type.TEACHER, true);
        when(repository.findById(7L)).thenReturn(Optional.of(borrower));
        when(repository.existsByCodeAndIdNot("DOC-200", 7L)).thenReturn(true);

        assertThatThrownBy(() -> service.actualizar(7L,
                new UpdateBorrowerRequest("DOC-200", null, null)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void eliminarAplicaBajaLogicaSinBorrarRegistro() {
        Borrower borrower = borrower(3L, "EST-003", "Maria Diaz", Borrower.Type.STUDENT, true);
        when(repository.findById(3L)).thenReturn(Optional.of(borrower));
        when(repository.saveAndFlush(borrower)).thenReturn(borrower);

        service.eliminar(3L);

        assertThat(borrower.isActive()).isFalse();
        verify(repository, never()).delete(any());
        verify(repository, never()).deleteById(any());
    }

    @Test
    void eliminarEsIdempotenteEnUnPrestatarioYaInactivo() {
        Borrower borrower = borrower(3L, "EST-003", "Maria Diaz", Borrower.Type.STUDENT, false);
        when(repository.findById(3L)).thenReturn(Optional.of(borrower));

        service.eliminar(3L);

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void encargadoPuedeConsultarPeroNoAdministrar() {
        autenticar("ROLE_ENCARGADO");
        when(repository.findAll()).thenReturn(List.of(
                borrower(1L, "EST-001", "Ana Perez", Borrower.Type.STUDENT, true)));

        List<BorrowerResponse> lista = service.listar();

        assertThat(lista).hasSize(1);
        assertThatThrownBy(() -> service.crear(
                new CreateBorrowerRequest("EST-002", "Otro", Borrower.Type.STUDENT)))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> service.eliminar(1L))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> service.actualizar(1L,
                new UpdateBorrowerRequest(null, "Nombre", null)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void devuelveNoEncontradoCuandoElIdNoExiste() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.obtener(99L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    private void autenticar(String rol) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "usuario", null, List.of(new SimpleGrantedAuthority(rol))));
    }

    private Borrower borrower(Long id, String code, String fullName, Borrower.Type type, boolean active) {
        Borrower borrower = new Borrower(code, fullName, type, active);
        ReflectionTestUtils.setField(borrower, "id", id);
        return borrower;
    }
}
