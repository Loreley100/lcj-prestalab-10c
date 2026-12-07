package com.prestalab.prestamos;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Component
public class JwtUtil {

    private final SecretKey key;
    private final long expirationSeconds;
    private final String issuer;
    private final String audience;

    public JwtUtil(@Value("${jwt.secret}") String secret,
                   @Value("${jwt.expiration-seconds:1800}") long expirationSeconds,
                   @Value("${jwt.issuer:prestalab}") String issuer,
                   @Value("${jwt.audience:prestalab-api}") String audience) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationSeconds = expirationSeconds;
        this.issuer = issuer;
        this.audience = audience;
    }

    public String generarToken(String username, String rol) {
        Instant ahora = Instant.now();
        Date expiracion = Date.from(ahora.plusSeconds(expirationSeconds));
        return Jwts.builder()
                .subject(username)
                .issuer(issuer)
                .audience().add(audience).and()
                .claim("role", rol)
                .issuedAt(Date.from(ahora))
                .expiration(expiracion)
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public String extraerUsername(String token) {
        return extraerClaim(token, Claims::getSubject);
    }

    public String extraerRol(String token) {
        return extraerClaim(token, claims -> claims.get("role", String.class));
    }

    public Date extraerFechaExpiracion(String token) {
        return extraerClaim(token, Claims::getExpiration);
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    private <T> T extraerClaim(String token, java.util.function.Function<Claims, T> resolver) {
        Claims claims = extraerTodosLosClaims(token);
        return resolver.apply(claims);
    }

    private Claims extraerTodosLosClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .requireIssuer(issuer)
                .requireAudience(audience)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean esTokenValido(String token, UsuarioPrincipal detallesUsuario) {
        final String username = extraerUsername(token);
        return username.equals(detallesUsuario.getUsername()) && !estaExpirado(token);
    }

    public boolean estaExpirado(String token) {
        return extraerFechaExpiracion(token).before(new Date());
    }
}
