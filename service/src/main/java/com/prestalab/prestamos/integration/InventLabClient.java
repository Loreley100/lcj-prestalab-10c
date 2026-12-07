package com.prestalab.prestamos.integration;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.core.ParameterizedTypeReference;

import java.util.List;

/**
 * Consulta el proveedor de InventLab con credencial de servicio dedicada
 * (X-Integration-Key). Nunca reenvia el JWT del usuario: las rutas de integracion
 * se autentican con la clave de consumidor.
 */
@Component
public class InventLabClient {

    private static final String RUTA_BASE = "/api/v1/integrations/equipment";

    private final RestClient restClient;
    private final String integrationKey;

    public InventLabClient(RestClient restClient, InventLabProperties properties) {
        this.restClient = restClient;
        this.integrationKey = properties.integrationKey();
    }

    public List<InventLabEquipmentResponse> listarDisponibles() {
        try {
            List<InventLabEquipmentResponse> equipos = restClient.get()
                    .uri(RUTA_BASE + "?status=AVAILABLE")
                    .header("X-Integration-Key", integrationKey)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<InventLabEquipmentResponse>>() {
                    });
            return equipos == null ? List.of() : equipos;
        } catch (RestClientResponseException ex) {
            throw responderAnteFallo(ex);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw responderAnteFallo(ex);
        }
    }

    public InventLabEquipmentResponse consultarEquipo(Long equipmentId) {
        try {
            InventLabEquipmentResponse ficha = restClient.get()
                    .uri(RUTA_BASE + "/{id}", equipmentId)
                    .header("X-Integration-Key", integrationKey)
                    .retrieve()
                    .body(InventLabEquipmentResponse.class);
            if (ficha == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "El equipo no existe en el proveedor de InventLab");
            }
            return ficha;
        } catch (RestClientResponseException ex) {
            throw responderAnteFallo(ex);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw responderAnteFallo(ex);
        }
    }

    private ResponseStatusException responderAnteFallo(Exception ex) {
        if (ex instanceof RestClientResponseException respuesta && respuesta.getStatusCode().value() == 404) {
            return new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "El equipo no existe en el proveedor de InventLab");
        }
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "El proveedor de InventLab no está disponible");
    }
}
