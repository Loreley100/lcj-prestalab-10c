package com.prestalab.prestamos;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DatosIniciales implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${prestalab.superadmin.username:}")
    private String superadminUsername;

    @Value("${prestalab.superadmin.password:}")
    private String superadminPassword;

    @Value("${prestalab.encargado.username:}")
    private String encargadoUsername;

    @Value("${prestalab.encargado.password:}")
    private String encargadoPassword;

    public DatosIniciales(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        if (superadminUsername != null && !superadminUsername.isBlank()
                && superadminPassword != null && !superadminPassword.isBlank()) {
            if (!usuarioRepository.existsByUsername(superadminUsername)) {
                Usuario superadmin = new Usuario(
                        superadminUsername,
                        passwordEncoder.encode(superadminPassword),
                        Usuario.Rol.SUPERADMIN
                );
                usuarioRepository.save(superadmin);
            }
        }

        if (encargadoUsername != null && !encargadoUsername.isBlank()
                && encargadoPassword != null && !encargadoPassword.isBlank()) {
            if (!usuarioRepository.existsByUsername(encargadoUsername)) {
                Usuario encargado = new Usuario(
                        encargadoUsername,
                        passwordEncoder.encode(encargadoPassword),
                        Usuario.Rol.ENCARGADO
                );
                usuarioRepository.save(encargado);
            }
        }
    }
}