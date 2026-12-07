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
    public void run(String... args) {
        crearSiNoExiste(superadminUsername, superadminPassword, Usuario.Rol.SUPER_ADMIN);
        crearSiNoExiste(encargadoUsername, encargadoPassword, Usuario.Rol.ENCARGADO);
    }

    private void crearSiNoExiste(String username, String password, Usuario.Rol rol) {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            return;
        }
        if (usuarioRepository.findByUsername(username).isPresent()) {
            return;
        }
        Usuario usuario = new Usuario(username, passwordEncoder.encode(password), rol);
        usuarioRepository.save(usuario);
    }
}
