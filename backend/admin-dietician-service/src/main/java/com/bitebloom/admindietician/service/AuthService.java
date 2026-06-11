package com.bitebloom.admindietician.service;

import com.bitebloom.admindietician.dto.request.LoginRequest;
import com.bitebloom.admindietician.dto.response.AuthResponse;
import com.bitebloom.admindietician.entity.Admin;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.exception.BadRequestException;
import com.bitebloom.admindietician.exception.ResourceNotFoundException;
import com.bitebloom.admindietician.repository.AdminRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.security.AccountPrincipal;
import com.bitebloom.admindietician.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AdminRepository adminRepository;
    private final DieticianRepository dieticianRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    public AuthResponse adminLogin(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        String username = request.getUsername();
        Admin admin = adminRepository.findByEmail(username)
                .orElseGet(() -> adminRepository.findByNameIgnoreCase(username)
                        .orElseGet(() -> adminRepository.findByEmailStartingWithIgnoreCase(username + "@")
                                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"))));

        if (!"ROLE_ADMIN".equals(admin.getRole())) {
            throw new BadRequestException("Not an admin account");
        }
        if (!admin.isActive()) {
            throw new BadRequestException("Admin account is disabled");
        }

        System.out.println("[CONSOLE LOG] Admin Logged In: " + admin.getEmail() + " (MongoDB)");
        System.out.println("  - Raw Password Payload: " + request.getRawPassword());
        System.out.println("  - Encrypted Password in DB: " + admin.getPassword());

        return buildResponse(admin.getId(), admin.getName(), admin.getEmail(), admin.getRole(), admin.getPassword(), null);
    }

    public AuthResponse dieticianLogin(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        String username = request.getUsername();
        Dietician dietician = dieticianRepository.findByEmail(username)
                .orElseGet(() -> dieticianRepository.findByNameIgnoreCase(username)
                        .orElseGet(() -> dieticianRepository.findByEmailStartingWithIgnoreCase(username + "@")
                                .orElseThrow(() -> new ResourceNotFoundException("Dietician not found"))));

        if (!dietician.isActive()) {
            throw new BadRequestException("Dietician account is disabled");
        }

        System.out.println("[CONSOLE LOG] Dietician Logged In: " + dietician.getEmail() + " (MongoDB)");
        System.out.println("  - Raw Password Payload: " + request.getRawPassword());
        System.out.println("  - Encrypted Password in DB: " + dietician.getPassword());

        return buildResponse(
                dietician.getId(),
                dietician.getName(),
                dietician.getEmail(),
                dietician.getRole(),
                dietician.getPassword(),
                dietician.getSpecialty());
    }

    private AuthResponse buildResponse(String id, String name, String email, String role, String password, String specialty) {
        AccountPrincipal principal = new AccountPrincipal(id, email, password, role, true, name);
        String token = jwtUtil.generateToken(principal, id, role);
        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(id)
                .name(name)
                .email(email)
                .role(role)
                .specialty(specialty)
                .build();
    }

    public AuthResponse dieticianGoogleLoginSimulate(String email) {
        Dietician dietician = dieticianRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Dietician not found with email: " + email));

        if (!dietician.isActive()) {
            throw new BadRequestException("Dietician account is disabled");
        }

        System.out.println("[CONSOLE LOG] Google SSO Simulated Dietician Login: " + dietician.getEmail() + " (MongoDB)");

        return buildResponse(
                dietician.getId(),
                dietician.getName(),
                dietician.getEmail(),
                dietician.getRole(),
                dietician.getPassword(),
                dietician.getSpecialty());
    }
}
