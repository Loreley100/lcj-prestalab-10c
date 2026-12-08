package com.prestalab.prestamos;

import com.prestalab.prestamos.integration.InventLabClient;
import com.prestalab.prestamos.integration.InventLabEquipmentResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping
public class LoanController {

    private final PrestamoService prestamoService;
    private final InventLabClient inventLabClient;

    public LoanController(PrestamoService prestamoService, InventLabClient inventLabClient) {
        this.prestamoService = prestamoService;
        this.inventLabClient = inventLabClient;
    }

    @GetMapping("/equipment-options")
    public List<InventLabEquipmentResponse> equipmentOptions(
            @RequestParam(name = "status", required = false) String status) {
        // Contrato fase 2.4: solo equipos disponibles del proveedor.
        if (status == null || "AVAILABLE".equals(status)) {
            return inventLabClient.listarDisponibles();
        }
        return inventLabClient.listarDisponibles().stream()
                .filter(e -> status.equals(e.status()))
                .toList();
    }

    @GetMapping("/loans")
    public List<PrestamoResponse> listar() {
        return prestamoService.listar();
    }

    @GetMapping("/loans/{id}")
    public PrestamoResponse obtener(@PathVariable Long id) {
        return prestamoService.obtener(id);
    }

    @PostMapping("/loans")
    @ResponseStatus(HttpStatus.CREATED)
    public PrestamoResponse crear(@Valid @RequestBody CreateLoanRequest request) {
        return prestamoService.crear(request);
    }

    @PostMapping("/loans/{id}/return")
    public PrestamoResponse devolver(@PathVariable Long id) {
        return prestamoService.devolver(id);
    }
}
