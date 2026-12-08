package com.prestalab.prestamos;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserResponse> listar() {
        return service.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse crear(@Valid @RequestBody CreateUserRequest request) {
        return service.crear(request);
    }

    @GetMapping("/{id}")
    public UserResponse obtener(@PathVariable Long id) {
        return service.obtener(id);
    }

    @PatchMapping("/{id}")
    public UserResponse actualizar(@PathVariable Long id,
                                   @Valid @RequestBody UpdateUserRequest request) {
        return service.actualizar(id, request);
    }

    @PatchMapping("/{id}/status")
    public UserResponse cambiarEstado(@PathVariable Long id,
                                      @Valid @RequestBody UpdateUserStatusRequest request) {
        return service.cambiarEstado(id, request);
    }
}
