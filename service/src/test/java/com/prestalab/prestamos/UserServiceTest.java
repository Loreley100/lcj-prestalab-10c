package com.prestalab.prestamos;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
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
class UserServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService service;

    @BeforeEach
    void setUp() {
        service = new UserService(usuarioRepository, passwordEncoder);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin", null, List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN")))
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void creaUsuarioConHashYNormalizaUsername() {
        when(usuarioRepository.existsByUsername("nuevo")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hash");
        when(usuarioRepository.saveAndFlush(any(Usuario.class))).thenAnswer(invocation -> {
            Usuario usuario = invocation.getArgument(0);
            ReflectionTestUtils.setField(usuario, "id", 3L);
            return usuario;
        });

        UserResponse response = service.crear(
                new CreateUserRequest("  nuevo  ", "password123", Usuario.Rol.ENCARGADO));

        assertThat(response.id()).isEqualTo(3L);
        assertThat(response.username()).isEqualTo("nuevo");
        assertThat(response.role()).isEqualTo("ENCARGADO");
        assertThat(response.active()).isTrue();
    }

    @Test
    void rechazaUsernameDuplicado() {
        when(usuarioRepository.existsByUsername("nuevo")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(
                new CreateUserRequest("nuevo", "password123", Usuario.Rol.ENCARGADO)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void impideDesactivarAlUltimoSuperAdminActivo() {
        Usuario admin = usuario(1L, "admin", Usuario.Rol.SUPER_ADMIN, true);
        when(usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN))
                .thenReturn(List.of(admin));
        when(usuarioRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> service.cambiarEstado(1L, new UpdateUserStatusRequest(false)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void permiteDesactivarUnAdminSiQuedaOtroActivo() {
        Usuario admin = usuario(1L, "admin", Usuario.Rol.SUPER_ADMIN, true);
        Usuario otro = usuario(2L, "admin2", Usuario.Rol.SUPER_ADMIN, true);
        when(usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN))
                .thenReturn(List.of(admin, otro));
        when(usuarioRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(admin));
        when(usuarioRepository.saveAndFlush(admin)).thenReturn(admin);

        UserResponse response = service.cambiarEstado(1L, new UpdateUserStatusRequest(false));

        assertThat(response.active()).isFalse();
        assertThat(admin.isActivo()).isFalse();
    }

    @Test
    void impideDegradarAlUltimoSuperAdminActivo() {
        Usuario admin = usuario(1L, "admin", Usuario.Rol.SUPER_ADMIN, true);
        when(usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN))
                .thenReturn(List.of(admin));
        when(usuarioRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> service.actualizar(
                1L, new UpdateUserRequest(null, Usuario.Rol.ENCARGADO, null)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void permiteCambiarRolSiQuedaOtroAdminActivo() {
        Usuario admin = usuario(1L, "admin", Usuario.Rol.SUPER_ADMIN, true);
        Usuario otro = usuario(2L, "admin2", Usuario.Rol.SUPER_ADMIN, true);
        when(usuarioRepository.findActiveByRolForUpdate(Usuario.Rol.SUPER_ADMIN))
                .thenReturn(List.of(admin, otro));
        when(usuarioRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(admin));
        when(usuarioRepository.saveAndFlush(admin)).thenReturn(admin);

        UserResponse response = service.actualizar(
                1L, new UpdateUserRequest(null, Usuario.Rol.ENCARGADO, null));

        assertThat(response.role()).isEqualTo("ENCARGADO");
    }

    private Usuario usuario(Long id, String username, Usuario.Rol rol, boolean activo) {
        Usuario usuario = new Usuario(username, "hash", rol, activo);
        ReflectionTestUtils.setField(usuario, "id", id);
        return usuario;
    }
}
