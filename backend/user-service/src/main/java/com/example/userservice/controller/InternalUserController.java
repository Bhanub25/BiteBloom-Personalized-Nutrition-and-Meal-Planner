package com.example.userservice.controller;

import com.example.userservice.dto.AppointmentDTO;
import com.example.userservice.dto.CalorieLogDTO;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.entity.WeightLog;
import com.example.userservice.service.AppointmentService;
import com.example.userservice.service.CalorieLogService;
import com.example.userservice.service.UserService;
import com.example.userservice.service.WeightLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/internal")
@Tag(name = "Internal Microservice Controller", description = "Secure service-to-service endpoints for Admin & Dietician tasks.")
@SecurityRequirement(name = "Bearer Authentication")
public class InternalUserController {

    private final UserService userService;
    private final CalorieLogService calorieLogService;
    private final AppointmentService appointmentService;
    private final WeightLogService weightLogService;

    public InternalUserController(UserService userService,
                                  CalorieLogService calorieLogService,
                                  AppointmentService appointmentService,
                                  WeightLogService weightLogService) {
        this.userService = userService;
        this.calorieLogService = calorieLogService;
        this.appointmentService = appointmentService;
        this.weightLogService = weightLogService;
    }

    @GetMapping("/users")
    @Operation(summary = "Get all users", description = "Retrieves complete list of registered users for Admin panel.")
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PutMapping("/users/{id}/block")
    @Operation(summary = "Toggle user blocked status", description = "Blocks or unblocks a user account by ID.")
    public ResponseEntity<UserDTO> toggleBlockUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.toggleBlockUser(id));
    }

    @DeleteMapping("/users/{id}")
    @Operation(summary = "Delete user account", description = "Deletes a user and their linked physical profile.")
    public ResponseEntity<Map<String, String>> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        Map<String, String> response = new HashMap<>();
        response.put("message", "User deleted successfully");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/appointments/dietician/{dieticianId}")
    @Operation(summary = "Get appointments for a specific dietician", description = "Fetches a list of appointments booked under a dietician ID.")
    public ResponseEntity<List<AppointmentDTO>> getDieticianAppointments(@PathVariable String dieticianId) {
        return ResponseEntity.ok(appointmentService.getDieticianAppointments(dieticianId));
    }

    @PutMapping("/appointments/{id}/status")
    @Operation(summary = "Update appointment status", description = "Accepts or rejects a user booking appointment.")
    public ResponseEntity<AppointmentDTO> updateAppointmentStatus(@PathVariable Long id, @RequestParam String status) {
        return ResponseEntity.ok(appointmentService.updateAppointmentStatus(id, status));
    }

    @GetMapping("/users/{userId}/calories")
    @Operation(summary = "Get progress logs for a user", description = "Fetches calorie tracking history logs for a user, allowing dieticians to monitor their progress.")
    public ResponseEntity<List<CalorieLogDTO>> getUserCalorieHistory(@PathVariable Long userId) {
        return ResponseEntity.ok(calorieLogService.getUserCalorieHistory(userId));
    }

    @GetMapping("/users/{userId}/weight-history")
    @Operation(summary = "Get weight history for a user", description = "Fetches weight tracking history logs for a user, allowing dieticians to monitor their progress.")
    public ResponseEntity<List<Map<String, Object>>> getUserWeightHistory(@PathVariable Long userId) {
        List<WeightLog> logs = weightLogService.getUserWeightHistory(userId);
        List<Map<String, Object>> mappedLogs = logs.stream().map(log -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", log.getId());
            map.put("weight", log.getWeight());
            map.put("bmi", log.getBmi());
            map.put("date", log.getDate());
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(mappedLogs);
    }
}
