package com.example.userservice.controller;

import com.example.userservice.dto.AppointmentDTO;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ResourceNotFoundException;
import com.example.userservice.repository.AppointmentRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.AppointmentService;
import com.example.userservice.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserService userService;
    private final AppointmentService appointmentService;

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.findAll().stream().filter(u -> !u.isBlocked()).count();
        long blockedUsers = totalUsers - activeUsers;
        
        List<String> allSubscriptionData = new java.util.ArrayList<>(AuthController.getSubscriptionCache().values());
        allSubscriptionData.addAll(userRepository.findAll().stream()
                .map(User::getSubscriptionData)
                .filter(s -> s != null && !s.isEmpty())
                .collect(Collectors.toList()));

        long activeSubscriptions = allSubscriptionData.stream()
                .filter(val -> val.contains("\"active\":true") || val.contains("\"active\": true"))
                .distinct()
                .count();

        long basicSubscriptions = allSubscriptionData.stream()
                .filter(val -> (val.contains("\"active\":true") || val.contains("\"active\": true")) && val.contains("\"planId\":\"basic\""))
                .distinct()
                .count();

        long premiumSubscriptions = allSubscriptionData.stream()
                .filter(val -> (val.contains("\"active\":true") || val.contains("\"active\": true")) && val.contains("\"planId\":\"premium\""))
                .distinct()
                .count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("activeUsers", activeUsers);
        stats.put("blockedUsers", blockedUsers);
        stats.put("activeSubscriptions", activeSubscriptions);
        stats.put("basicSubscriptions", basicSubscriptions);
        stats.put("premiumSubscriptions", premiumSubscriptions);
        
        return Map.of("data", stats);
    }

    @GetMapping("/users")
    public Map<String, Object> getAllUsers() {
        return Map.of("data", userService.getAllUsers());
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<Void> updateUserStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        boolean active = body.getOrDefault("active", true);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        
        if (user.isBlocked() == active) {
            userService.toggleBlockUser(id);
        }
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/appointments")
    public Map<String, Object> getAllAppointments() {
        List<AppointmentDTO> list = appointmentRepository.findAll().stream()
                .map(appt -> AppointmentDTO.builder()
                        .id(appt.getId())
                        .userId(appt.getUser().getId())
                        .username(appt.getUser().getUsername())
                        .dieticianId(appt.getDieticianId())
                        .appointmentDate(appt.getAppointmentDate())
                        .status(appt.getStatus())
                        .notes(appt.getNotes())
                        .reason(appt.getReason())
                        .meetingId(appt.getMeetingId())
                        .build())
                .collect(Collectors.toList());
        return Map.of("data", list);
    }

    @PatchMapping("/appointments/{id}/status")
    public Map<String, Object> updateAppointmentStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        AppointmentDTO updated = appointmentService.updateAppointmentStatus(id, status);
        return Map.of("data", updated);
    }
}