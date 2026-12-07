package com.prestalab.prestamos.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.core.ParameterizedTypeReference;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InventLabClientTest {

    private static final String CLAVE = "inventlab-test-key";

    private HttpServer servidor;
    private InventLabClient client;

    @BeforeEach
    void setUp() throws IOException {
        servidor = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        servidor.createContext("/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            String clave = exchange.getRequestHeaders().getFirst("X-Integration-Key");
            if (!CLAVE.equals(clave)) {
                responder(exchange, 401, "{\"code\":\"UNAUTHORIZED\",\"message\":\"Clave invalida\"}");
                return;
            }
            if ("/api/v1/integrations/equipment".equals(path)) {
                responder(exchange, 200, "["
                        + "{\"id\":42,\"code\":\"EQ-001\",\"name\":\"Multímetro digital\",\"category\":\"Electrónica\",\"laboratory\":\"Lab A\",\"status\":\"AVAILABLE\"},"
                        + "{\"id\":43,\"code\":\"EQ-002\",\"name\":\"Osciloscopio\",\"category\":\"Electrónica\",\"laboratory\":\"Lab A\",\"status\":\"LOANED\"}"
                        + "]");
                return;
            }
            if ("/api/v1/integrations/equipment/42".equals(path)) {
                responder(exchange, 200, "{\"id\":42,\"code\":\"EQ-001\",\"name\":\"Multímetro digital\",\"category\":\"Electrónica\",\"laboratory\":\"Lab A\",\"status\":\"AVAILABLE\"}");
                return;
            }
            if ("/api/v1/integrations/equipment/99".equals(path)) {
                responder(exchange, 404, "{\"code\":\"NOT_FOUND\",\"message\":\"Equipo no encontrado\"}");
                return;
            }
            responder(exchange, 500, "{\"code\":\"ERROR\",\"message\":\"Fallo del proveedor\"}");
        });
        servidor.start();
        int puerto = servidor.getAddress().getPort();
        RestClient restClient = RestClient.builder()
                .baseUrl("http://localhost:" + puerto)
                .requestFactory(new SimpleClientHttpRequestFactory())
                .build();
        client = new InventLabClient(restClient, new InventLabProperties("http://localhost", CLAVE, 2000, 5000));
    }

    @AfterEach
    void tearDown() {
        if (servidor != null) {
            servidor.stop(0);
        }
    }

    @Test
    void listaEquiposDisponiblesConFichasDelProveedor() {
        List<InventLabEquipmentResponse> equipos = client.listarDisponibles();

        assertThat(equipos).hasSize(2);
        assertThat(equipos.get(0).id()).isEqualTo(42L);
        assertThat(equipos.get(0).status()).isEqualTo("AVAILABLE");
        assertThat(equipos.get(1).status()).isEqualTo("LOANED");
    }

    @Test
    void consultaEquipoDisponibleDevuelveFicha() throws Exception {
        InventLabEquipmentResponse ficha = client.consultarEquipo(42L);

        assertThat(ficha.id()).isEqualTo(42L);
        assertThat(ficha.code()).isEqualTo("EQ-001");
        assertThat(ficha.name()).isEqualTo("Multímetro digital");
        assertThat(ficha.category()).isEqualTo("Electrónica");
        assertThat(ficha.laboratory()).isEqualTo("Lab A");
        assertThat(ficha.status()).isEqualTo("AVAILABLE");
    }

    @Test
    void consultaEquipoInexistenteDelProveedorDevuelve404() {
        assertThatThrownBy(() -> client.consultarEquipo(99L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void consultaEquipoConProveedorNoDisponibleDevuelve503() {
        assertThatThrownBy(() -> client.consultarEquipo(77L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @Test
    void consultaEquipoConProveedorCaídoDevuelve503() {
        InventLabClient clienteSinServidor = new InventLabClient(
                RestClient.builder()
                        .baseUrl("http://localhost:1")
                        .requestFactory(new SimpleClientHttpRequestFactory())
                        .build(),
                new InventLabProperties("http://localhost", CLAVE, 2000, 5000));

        assertThatThrownBy(() -> clienteSinServidor.consultarEquipo(42L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
    }

    private void responder(com.sun.net.httpserver.HttpExchange exchange, int status, String json) throws IOException {
        byte[] cuerpo = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, cuerpo.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(cuerpo);
        }
    }
}
