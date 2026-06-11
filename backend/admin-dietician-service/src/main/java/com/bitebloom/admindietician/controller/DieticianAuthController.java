package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.dto.request.LoginRequest;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import com.bitebloom.admindietician.dto.response.AuthResponse;
import com.bitebloom.admindietician.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dietician/auth")
@RequiredArgsConstructor
@Tag(name = "Dietician Authentication")
public class DieticianAuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Dietician login successful", authService.dieticianLogin(request)));
    }

    @GetMapping("/google-login")
    public ResponseEntity<ApiResponse<AuthResponse>> googleLogin(@RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.success("Google login successful", authService.dieticianGoogleLoginSimulate(email)));
    }
}
