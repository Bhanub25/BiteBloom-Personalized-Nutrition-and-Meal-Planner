package com.example.userservice.controller;

import com.example.userservice.dto.AppointmentDTO;
import com.example.userservice.service.AppointmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
@Tag(name = "Appointment Controller", description = "Endpoints for booking appointments with dieticians and viewing schedules.")
@SecurityRequirement(name = "Bearer Authentication")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    @Operation(summary = "Book an appointment", description = "Books a new slot with a dietician. By default, status is set to PENDING.")
    public ResponseEntity<AppointmentDTO> bookAppointment(Principal principal, @Valid @RequestBody AppointmentDTO appointmentDTO) {
        return ResponseEntity.ok(appointmentService.bookAppointment(principal.getName(), appointmentDTO));
    }

    @GetMapping("/my")
    @Operation(summary = "Get user's booked appointments", description = "Retrieves a list of all appointments booked by the active logged-in user.")
    public ResponseEntity<List<AppointmentDTO>> getMyAppointments(Principal principal) {
        return ResponseEntity.ok(appointmentService.getMyAppointments(principal.getName()));
    }
}
