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
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
@Tag(name = "Admin Authentication")
public class AdminAuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Admin login successful", authService.adminLogin(request)));
    }
}
