package com.prestalab.prestamos;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtAuthenticationEntryPoint authenticationEntryPoint;
    private final JwtAccessDeniedHandler accessDeniedHandler;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter,
                          JwtAuthenticationEntryPoint authenticationEntryPoint,
                          JwtAccessDeniedHandler accessDeniedHandler) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(UserDetailsService userDetailsService,
                                                       PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(authProvider);
    }

    /**
     * Evita que Spring Boot registre el filtro JWT dos veces (como filtro de servlet
     * y dentro de la cadena de seguridad). Solo debe ejecutarse dentro de la cadena.
     */
    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration(JwtAuthenticationFilter filter) {
        FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler)
                )
                .authorizeHttpRequests(auth -> auth
                        // Login y error son públicos; el resto de auth exige token.
                        .requestMatchers("/auth/login", "/error").permitAll()
                        .requestMatchers("/actuator/health", "/actuator").permitAll()
                        .requestMatchers("/auth/**").authenticated()
                        // Consulta de historial/inventario/prestatarios: ambos roles autenticados.
                        // Las rutas legacy de escritura de préstamos (/prestamos POST/PATCH) están
                        // deshabilitadas: el alta/devolución se realiza exclusivamente por /loans.
                        .requestMatchers(HttpMethod.GET,
                                "/prestamos/**", "/categorias/**", "/equipos/**",
                                "/borrowers", "/borrowers/**")
                        .hasAnyRole("SUPER_ADMIN", "ENCARGADO")
                        // Contrato definitivo de préstamos (fase 2.4): /loans y /equipment-options.
                        .requestMatchers(HttpMethod.GET, "/loans/**", "/equipment-options")
                        .hasAnyRole("SUPER_ADMIN", "ENCARGADO")
                        .requestMatchers(HttpMethod.POST, "/loans/**")
                        .hasAnyRole("SUPER_ADMIN", "ENCARGADO")
                        // Gestión de usuarios: solo SUPER_ADMIN.
                        .requestMatchers("/users/**")
                        .hasRole("SUPER_ADMIN")
                        // Prestatarios: alta, edición y baja lógica solo SUPER_ADMIN;
                        // la consulta ya quedó permitida a ambos roles arriba.
                        .requestMatchers(HttpMethod.POST, "/borrowers")
                        .hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/borrowers/**")
                        .hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/borrowers/**")
                        .hasRole("SUPER_ADMIN")
                        // Altas, cambios y bajas de catálogos: solo SUPER_ADMIN.
                        .requestMatchers(HttpMethod.POST, "/categorias/**", "/equipos/**")
                        .hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/categorias/**", "/equipos/**")
                        .hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/categorias/**", "/equipos/**")
                        .hasRole("SUPER_ADMIN")
                        .anyRequest().denyAll()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
