package com.prestalab.prestamos;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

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
    @Transactional
    public void run(String... args) throws Exception {
        if (superadminUsername != null && !superadminUsername.isBlank()
                && superadminPassword != null && !superadminPassword.isBlank()) {
            Usuario superadmin = usuarioRepository.findByUsername(superadminUsername);
            if (superadmin == null) {
                superadmin = new Usuario(superadminUsername, null, Usuario.Rol.SUPERADMIN);
            }
            superadmin.setPassword(passwordEncoder.encode(superadminPassword));
            superadmin.setRol(Usuario.Rol.SUPERADMIN);
            usuarioRepository.save(superadmin);
        }

        if (encargadoUsername != null && !encargadoUsername.isBlank()
                && encargadoPassword != null && !encargadoPassword.isBlank()) {
            Usuario encargado = usuarioRepository.findByUsername(encargadoUsername);
            if (encargado == null) {
                encargado = new Usuario(encargadoUsername, null, Usuario.Rol.ENCARGADO);
            }
            encargado.setPassword(passwordEncoder.encode(encargadoPassword));
            encargado.setRol(Usuario.Rol.ENCARGADO);
            usuarioRepository.save(encargado);
        }
    }
}