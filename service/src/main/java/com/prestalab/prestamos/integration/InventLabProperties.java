package com.prestalab.prestamos.integration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "inventlab")
public record InventLabProperties(
        String baseUrl,
        String integrationKey,
        int connectTimeoutMs,
        int readTimeoutMs) {
}
