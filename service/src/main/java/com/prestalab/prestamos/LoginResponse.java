package com.prestalab.prestamos;

public record LoginResponse(String accessToken, String tokenType, long expiresIn, AuthUserResponse user) {
}
