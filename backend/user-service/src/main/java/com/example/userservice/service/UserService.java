package com.example.userservice.service;

import com.example.userservice.dto.*;
import java.util.List;

public interface UserService {
    AuthResponse registerUser(RegisterRequest registerRequest);
    AuthResponse loginUser(AuthRequest authRequest);
    UserProfileResponse getProfile(String username);
    UserProfileResponse updateProfile(String username, ProfileRequest profileRequest);
    UserProfileResponse uploadProfileImage(String username, String base64Image);
    String requestPasswordReset(String email);
    void resetPassword(String token, String newPassword);
    
    // Internal Admin features called via microservice requests
    List<UserDTO> getAllUsers();
    UserDTO toggleBlockUser(Long id);
    void deleteUser(Long id);
    void changePassword(String username, String currentPassword, String newPassword);
    AuthResponse googleLoginSimulate(String email);
}
