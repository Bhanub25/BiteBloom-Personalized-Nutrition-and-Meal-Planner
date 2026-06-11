package com.example.userservice.controller;

import com.example.userservice.dto.ProfileRequest;
import jakarta.servlet.http.HttpServletRequest;
import com.example.userservice.dto.UserProfileResponse;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ResourceNotFoundException;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@Tag(name = "User Controller", description = "Endpoints for retrieving logged-in user profile, modifying health metrics, and session information.")
@SecurityRequirement(name = "Bearer Authentication")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final com.example.userservice.util.DietPlanHelper dietPlanHelper;

    public UserController(UserService userService, UserRepository userRepository, com.example.userservice.util.DietPlanHelper dietPlanHelper) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.dietPlanHelper = dietPlanHelper;
    }

    @GetMapping({"/api/users/profile", "/profile"})
    @Operation(summary = "Get user profile", description = "Retrieves height, weight, BMI, target calories and physical parameters for the logged-in user.")
    public ResponseEntity<UserProfileResponse> getProfile(Principal principal, HttpServletRequest request) {
        UserProfileResponse response = userService.getProfile(principal.getName());
        int dieticianCals = dietPlanHelper.getDietPlanCalories(request.getHeader("Authorization"));
        if (dieticianCals > 0) {
            response.setTargetCalories(dieticianCals);
        }
        return ResponseEntity.ok(response);
    }

    @PutMapping({"/api/users/profile", "/profile"})
    @Operation(summary = "Update user profile", description = "Modifies physical parameters (height, weight, activity levels) and automatically re-calculates target calories and BMI.")
    public ResponseEntity<UserProfileResponse> updateProfile(Principal principal, @Valid @RequestBody ProfileRequest profileRequest, HttpServletRequest request) {
        UserProfileResponse response = userService.updateProfile(principal.getName(), profileRequest);
        int dieticianCals = dietPlanHelper.getDietPlanCalories(request.getHeader("Authorization"));
        if (dieticianCals > 0) {
            response.setTargetCalories(dieticianCals);
        }
        return ResponseEntity.ok(response);
    }

    @PutMapping({"/api/users/profile/update", "/profile/update"})
    @Operation(summary = "Update user profile (Alias)", description = "Modifies physical parameters (height, weight, activity levels) and automatically re-calculates target calories and BMI.")
    public ResponseEntity<UserProfileResponse> updateProfileAlias(Principal principal, @Valid @RequestBody ProfileRequest profileRequest, HttpServletRequest request) {
        UserProfileResponse response = userService.updateProfile(principal.getName(), profileRequest);
        int dieticianCals = dietPlanHelper.getDietPlanCalories(request.getHeader("Authorization"));
        if (dieticianCals > 0) {
            response.setTargetCalories(dieticianCals);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping({"/api/users/profile/upload-image", "/profile/upload-image"})
    @Operation(summary = "Upload user profile image", description = "Saves a profile image as base64 string.")
    public ResponseEntity<UserProfileResponse> uploadProfileImage(Principal principal, @RequestBody java.util.Map<String, String> body, HttpServletRequest request) {
        String base64Image = body.get("image");
        if (base64Image == null || base64Image.trim().isEmpty()) {
            throw new RuntimeException("Image is required");
        }
        UserProfileResponse response = userService.uploadProfileImage(principal.getName(), base64Image);
        int dieticianCals = dietPlanHelper.getDietPlanCalories(request.getHeader("Authorization"));
        if (dieticianCals > 0) {
            response.setTargetCalories(dieticianCals);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping({"/api/users/me", "/me"})
    @Operation(summary = "Get current authenticated session information", description = "Returns basic identification details like ID, username, email, roles, and blocked status.")
    public ResponseEntity<UserDTO> getMe(Principal principal) {
        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + principal.getName()));
        
        return ResponseEntity.ok(UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .blocked(user.isBlocked())
                .build());
    }

    @PutMapping({"/api/users/profile/change-password", "/profile/change-password"})
    @Operation(summary = "Change password", description = "Updates user password after verifying current password.")
    public ResponseEntity<Void> changePassword(Principal principal, @RequestBody java.util.Map<String, String> body) {
        String currentPassword = com.example.userservice.util.EncryptionUtil.decrypt(body.get("currentPassword"));
        String newPassword = com.example.userservice.util.EncryptionUtil.decrypt(body.get("newPassword"));
        if (currentPassword == null || newPassword == null) {
            throw new RuntimeException("Current and new passwords are required");
        }
        userService.changePassword(principal.getName(), currentPassword, newPassword);
        return ResponseEntity.ok().build();
    }
}
