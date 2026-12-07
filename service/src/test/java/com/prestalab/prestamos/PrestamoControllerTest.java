package com.prestalab.prestamos;

import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PrestamoControllerTest {

    @Test
    void rutasLegacyDeEscrituraNoExponenCreacionNiDevolucion() {
        List<String> postPaths = Arrays.stream(PrestamoController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(PostMapping.class))
                .flatMap(m -> Arrays.stream(m.getAnnotation(PostMapping.class).value()))
                .toList();
        List<String> patchPaths = Arrays.stream(PrestamoController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(PatchMapping.class))
                .flatMap(m -> Arrays.stream(m.getAnnotation(PatchMapping.class).value()))
                .toList();

        assertThat(postPaths).isEmpty();
        assertThat(patchPaths).isEmpty();

        RequestMapping mapping = PrestamoController.class.getAnnotation(RequestMapping.class);
        assertThat(mapping.value()).containsExactly("/prestamos");
        // Solo quedan endpoints de consulta (GET) declarados en el controlador.
        assertThat(Arrays.stream(PrestamoController.class.getDeclaredMethods())
                .map(Method::getName))
                .containsExactlyInAnyOrder("listar", "obtener");
    }
}
