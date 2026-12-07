package com.prestalab.prestamos;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DatosInicialesTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void noSobrescribeUsuariosExistentes() {
        DatosIniciales datos = datosIniciales();
        Usuario existente = new Usuario("superadmin", "hash-viejo", Usuario.Rol.SUPER_ADMIN);
        when(usuarioRepository.findByUsername("superadmin")).thenReturn(Optional.of(existente));
        when(usuarioRepository.findByUsername("encargado")).thenReturn(Optional.of(existente));

        datos.run();

        verify(usuarioRepository, never()).save(any());
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void creaUsuariosFaltantesConHash() {
        DatosIniciales datos = datosIniciales();
        when(usuarioRepository.findByUsername("superadmin")).thenReturn(Optional.empty());
        when(usuarioRepository.findByUsername("encargado")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("clave-superadmin")).thenReturn("hash-superadmin");
        when(passwordEncoder.encode("clave-encargado")).thenReturn("hash-encargado");

        datos.run();

        ArgumentCaptor<Usuario> captor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository, times(2)).save(captor.capture());
        assertThat(captor.getAllValues())
                .extracting(Usuario::getUsername)
                .containsExactly("superadmin", "encargado");
        assertThat(captor.getAllValues())
                .extracting(Usuario::getRol)
                .containsExactly(Usuario.Rol.SUPER_ADMIN, Usuario.Rol.ENCARGADO);
        assertThat(captor.getAllValues())
                .extracting(Usuario::getPassword)
                .containsExactly("hash-superadmin", "hash-encargado");
    }

    private DatosIniciales datosIniciales() {
        DatosIniciales datos = new DatosIniciales(usuarioRepository, passwordEncoder);
        ReflectionTestUtils.setField(datos, "superadminUsername", "superadmin");
        ReflectionTestUtils.setField(datos, "superadminPassword", "clave-superadmin");
        ReflectionTestUtils.setField(datos, "encargadoUsername", "encargado");
        ReflectionTestUtils.setField(datos, "encargadoPassword", "clave-encargado");
        return datos;
    }
}
