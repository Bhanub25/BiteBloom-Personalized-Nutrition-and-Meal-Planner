package com.example.userservice.controller;

import com.example.userservice.dto.AuthRequest;
import com.example.userservice.dto.AuthResponse;
import com.example.userservice.dto.ForgotPasswordRequest;
import com.example.userservice.dto.RegisterRequest;
import com.example.userservice.dto.ResetPasswordRequest;
import com.example.userservice.service.UserService;
import com.example.userservice.repository.UserRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

@RestController
@RequestMapping("/api/auth")
@Tag(
        name = "Authentication Controller",
        description = "Endpoints for User Registration, Login and Password Reset"
)
public class AuthController {

    private final UserService userService;
    private final UserRepository userRepository;

    public AuthController(UserService userService, UserRepository userRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
    }

    // REGISTER
    @PostMapping("/register")
    @Operation(
            summary = "Register a new user",
            description = "Registers a new user, hashes the password, creates a profile, and returns JWT token."
    )
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest registerRequest
    ) {

        return ResponseEntity.ok(
                userService.registerUser(registerRequest)
        );
    }

    // LOGIN
    @PostMapping("/login")
    @Operation(
            summary = "User Login",
            description = "Authenticates user credentials and returns JWT token."
    )
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody AuthRequest authRequest
    ) {

        return ResponseEntity.ok(
                userService.loginUser(authRequest)
        );
    }

    // FORGOT PASSWORD
    @PostMapping("/forgot-password")
    @Operation(
            summary = "Forgot Password",
            description = "Generates password reset token and sends reset instructions."
    )
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request
    ) {

        String token = userService.requestPasswordReset(request.getEmail());

        Map<String, String> body = new HashMap<>();

        body.put(
                "message",
                "OTP sent successfully to your email!"
        );
        body.put("otp", token);

        return ResponseEntity.ok(body);
    }

    // RESET PASSWORD
    @PostMapping("/reset-password")
    @Operation(
            summary = "Reset Password",
            description = "Resets the user password using reset token."
    )
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {

        userService.resetPassword(
                request.getToken(),
                request.getNewPassword()
        );

        Map<String, String> body = new HashMap<>();

        body.put(
                "message",
                "Password updated successfully. You can log in now."
        );

        return ResponseEntity.ok(body);
    }

    private static final Map<String, String> subscriptionCache = new ConcurrentHashMap<>();

    public static Map<String, String> getSubscriptionCache() {
        return subscriptionCache;
    }

    @GetMapping("/subscription")
    @Operation(
            summary = "Get cached subscription state",
            description = "Checks the public in-memory cache for any active subscription data for sync."
    )
    public ResponseEntity<Map<String, Object>> getSubscriptionState(@RequestParam String email) {
        String normalizedEmail = email.toLowerCase().trim();
        String data = null;
        var userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (userOpt.isPresent() && userOpt.get().getSubscriptionData() != null) {
            data = userOpt.get().getSubscriptionData();
        } else {
            data = subscriptionCache.get(normalizedEmail);
        }

        Map<String, Object> response = new HashMap<>();
        if (data == null) {
            response.put("active", false);
            response.put("planId", null);
        } else {
            try {
                JSONObject json = new JSONObject(data);
                boolean active = json.optBoolean("active", false);
                response.put("active", active);
                response.put("planId", json.optString("planId", null));
            } catch (Exception e) {
                response.put("active", false);
                response.put("planId", null);
            }
            response.put("subscriptionData", data);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/subscription")
    @Operation(
            summary = "Update cached subscription state",
            description = "Updates the public in-memory cache with new subscription details."
    )
    public ResponseEntity<Map<String, String>> setSubscriptionState(
            @RequestParam String email,
            @RequestBody String subscriptionData
    ) {
        String normalizedEmail = email.toLowerCase().trim();
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(user -> {
            user.setSubscriptionData(subscriptionData);
            userRepository.save(user);
        });

        subscriptionCache.put(normalizedEmail, subscriptionData);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Subscription synced successfully");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/users-list")
    @Operation(
            summary = "Get list of all users",
            description = "Public endpoint to retrieve basic info of all registered users for Google login presets."
    )
    public ResponseEntity<java.util.List<Map<String, String>>> getAllUsersPublic() {
        var users = userRepository.findAll();
        java.util.List<Map<String, String>> result = users.stream()
                .filter(u -> "ROLE_USER".equalsIgnoreCase(u.getRole()) || "USER".equalsIgnoreCase(u.getRole()))
                .map(u -> {
                    Map<String, String> map = new HashMap<>();
                    map.put("name", u.getUsername());
                    map.put("email", u.getEmail());
                    map.put("role", "User");
                    return map;
                })
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/google-login")
    @Operation(
            summary = "Simulate Google Login for any user email",
            description = "Public endpoint to simulate Google Single Sign-On by issuing a JWT token directly for any email."
    )
    public ResponseEntity<AuthResponse> googleLogin(@RequestParam String email) {
        return ResponseEntity.ok(userService.googleLoginSimulate(email));
    }
}