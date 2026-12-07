package com.prestalab.prestamos;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "01234567890123456789012345678901";

    @Test
    void generaTokenConEmisorAudienciaAlgoritmoYExpiracion() {
        JwtUtil jwtUtil = new JwtUtil(SECRET, 1800, "prestalab-test", "prestalab-api-test");

        String token = jwtUtil.generarToken("usuario", "ENCARGADO");
        Claims claims = Jwts.parser()
                .verifyWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .requireIssuer("prestalab-test")
                .requireAudience("prestalab-api-test")
                .build()
                .parseSignedClaims(token)
                .getPayload();

        assertThat(claims.getSubject()).isEqualTo("usuario");
        assertThat(claims.get("role", String.class)).isEqualTo("ENCARGADO");
        assertThat(claims.getIssuer()).isEqualTo("prestalab-test");
        assertThat(claims.getAudience()).contains("prestalab-api-test");
        assertThat(claims.getExpiration()).isAfter(new Date());
        assertThat(Jwts.parser().verifyWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .build().parseSignedClaims(token).getHeader().getAlgorithm()).isEqualTo("HS256");
    }

    @Test
    void rechazaTokenConOtroEmisorOOtraAudiencia() {
        JwtUtil emisor = new JwtUtil(SECRET, 1800, "prestalab-test", "prestalab-api-test");
        String token = emisor.generarToken("usuario", "ENCARGADO");

        JwtUtil otroEmisor = new JwtUtil(SECRET, 1800, "otro-emisor", "prestalab-api-test");
        JwtUtil otraAudiencia = new JwtUtil(SECRET, 1800, "prestalab-test", "otra-audiencia");

        assertThatThrownBy(() -> otroEmisor.extraerUsername(token)).isInstanceOf(RuntimeException.class);
        assertThatThrownBy(() -> otraAudiencia.extraerUsername(token)).isInstanceOf(RuntimeException.class);
    }

    @Test
    void rechazaTokenVencido() {
        JwtUtil jwtUtil = new JwtUtil(SECRET, 0, "prestalab-test", "prestalab-api-test");
        String token = jwtUtil.generarToken("usuario", "ENCARGADO");

        assertThatThrownBy(() -> jwtUtil.estaExpirado(token))
                .isInstanceOf(ExpiredJwtException.class);
    }
}
