package com.example.userservice.service;

import com.example.userservice.dto.*;
import com.example.userservice.entity.PasswordResetToken;
import com.example.userservice.entity.User;
import com.example.userservice.entity.UserProfile;
import com.example.userservice.exception.ResourceNotFoundException;
import com.example.userservice.repository.PasswordResetTokenRepository;
import com.example.userservice.repository.UserProfileRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.repository.GoalRepository;
import com.example.userservice.repository.WeightLogRepository;
import com.example.userservice.entity.WeightLog;
import com.example.userservice.entity.Goal;
import com.example.userservice.entity.CalorieLog;
import com.example.userservice.entity.WaterLog;
import com.example.userservice.entity.Appointment;
import com.example.userservice.repository.AppointmentRepository;
import com.example.userservice.repository.CalorieLogRepository;
import com.example.userservice.repository.WaterLogRepository;
import com.example.userservice.security.JwtTokenProvider;
import java.time.LocalDate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.SimpleMailMessage;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final GoalRepository goalRepository;
    private final WeightLogRepository weightLogRepository;
    private final AppointmentRepository appointmentRepository;
    private final CalorieLogRepository calorieLogRepository;
    private final WaterLogRepository waterLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final JavaMailSender mailSender;

    public UserServiceImpl(UserRepository userRepository,
                           UserProfileRepository userProfileRepository,
                           PasswordResetTokenRepository passwordResetTokenRepository,
                           GoalRepository goalRepository,
                           WeightLogRepository weightLogRepository,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtTokenProvider tokenProvider,
                           JavaMailSender mailSender,
                           AppointmentRepository appointmentRepository,
                           CalorieLogRepository calorieLogRepository,
                           WaterLogRepository waterLogRepository) {

        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.goalRepository = goalRepository;
        this.weightLogRepository = weightLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
        this.mailSender = mailSender;
        this.appointmentRepository = appointmentRepository;
        this.calorieLogRepository = calorieLogRepository;
        this.waterLogRepository = waterLogRepository;
    }

    // REGISTER USER
    @Override
    public AuthResponse registerUser(RegisterRequest registerRequest) {

        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            throw new RuntimeException("Username already exists");
        }

        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            throw new RuntimeException("Email already exists");
        }

        User user = User.builder()
                .username(registerRequest.getUsername())
                .email(registerRequest.getEmail())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .role(registerRequest.getRole() != null
                        ? registerRequest.getRole()
                        : "ROLE_USER")
                .blocked(false)
                .build();

        User savedUser = userRepository.save(user);

        // AUTO LOGIN AFTER REGISTER
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        registerRequest.getUsername(),
                        registerRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String jwt = tokenProvider.generateToken(authentication);

        System.out.println("[CONSOLE LOG] New User Registered: " + savedUser.getEmail() + " (Oracle DB)");
        System.out.println("  - Raw Password Payload: " + registerRequest.getRawPassword());
        System.out.println("  - Encrypted Password in DB: " + savedUser.getPassword());

        return AuthResponse.builder()
                .token(jwt)
                .username(savedUser.getUsername())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .userId(savedUser.getId())
                .build();
    }

    // LOGIN USER
    @Override
    public AuthResponse loginUser(AuthRequest authRequest) {

        User user = userRepository.findByUsername(authRequest.getUsername())
                .or(() -> userRepository.findByEmail(authRequest.getUsername()))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with username or email: "
                                        + authRequest.getUsername()
                        )
                );

        if (user.isBlocked()) {
            throw new RuntimeException(
                    "User account is blocked. Please contact support."
            );
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        authRequest.getUsername(),
                        authRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String jwt = tokenProvider.generateToken(authentication);

        System.out.println("[CONSOLE LOG] User Logged In: " + user.getEmail() + " (Oracle DB)");
        System.out.println("  - Raw Password Payload: " + authRequest.getRawPassword());
        System.out.println("  - Encrypted Password in DB: " + user.getPassword());

        return AuthResponse.builder()
                .token(jwt)
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .userId(user.getId())
                .build();
    }

    // GET PROFILE
    @Override
    public UserProfileResponse getProfile(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with username: " + username
                        )
                );

        Optional<UserProfile> profileOpt = userProfileRepository.findByUserId(user.getId());
        if (profileOpt.isEmpty()) {
            return UserProfileResponse.builder()
                    .userId(user.getId())
                    .username(user.getUsername())
                    .email(user.getEmail())
                    .age(0)
                    .gender("")
                    .height(0.0)
                    .weight(0.0)
                    .startingWeight(0.0)
                    .targetWeight(0.0)
                    .activityLevel("")
                    .bmi(0.0)
                    .targetCalories(0)
                    .phoneNumber("")
                    .location("")
                    .healthCondition("")
                    .build();
        }

        UserProfile profile = profileOpt.get();
        if ((profile.getStartingWeight() == null || profile.getStartingWeight() == 0.0) && profile.getWeight() > 0.0) {
            List<WeightLog> logs = weightLogRepository.findByUserIdOrderByDateAsc(user.getId());
            if (!logs.isEmpty()) {
                profile.setStartingWeight(logs.get(0).getWeight());
            } else {
                profile.setStartingWeight(profile.getWeight());
            }
            profile = userProfileRepository.save(profile);
        }

        return mapToProfileResponse(profile);
    }

    // UPDATE PROFILE
    @Override
    public UserProfileResponse updateProfile(String username,
                                             ProfileRequest profileRequest) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with username: " + username
                        )
                );

        UserProfile profile = userProfileRepository.findByUserId(user.getId())
                .orElseGet(() ->
                        UserProfile.builder()
                                .user(user)
                                .build()
                );

        profile.setAge(profileRequest.getAge());
        profile.setGender(profileRequest.getGender());
        profile.setHeight(profileRequest.getHeight());
        profile.setWeight(profileRequest.getWeight());
        if ((profile.getStartingWeight() == null || profile.getStartingWeight() == 0.0) && profileRequest.getWeight() > 0.0) {
            profile.setStartingWeight(profileRequest.getWeight());
        }
        profile.setTargetWeight(profileRequest.getTargetWeight());
        profile.setActivityLevel(profileRequest.getActivityLevel());
        profile.setPhoneNumber(profileRequest.getPhoneNumber());
        profile.setLocation(profileRequest.getLocation());
        profile.setHealthCondition(profileRequest.getHealthCondition());

        profile.calculateBmiAndCalories();

        UserProfile updatedProfile = userProfileRepository.save(profile);

        // Record to WeightLog
        LocalDate today = LocalDate.now();
        Optional<WeightLog> existingLogOpt = weightLogRepository.findByUserIdAndDate(user.getId(), today);
        if (existingLogOpt.isPresent()) {
            WeightLog existingLog = existingLogOpt.get();
            existingLog.setWeight(updatedProfile.getWeight());
            existingLog.setBmi(updatedProfile.getBmi());
            weightLogRepository.save(existingLog);
        } else {
            weightLogRepository.save(WeightLog.builder()
                    .user(user)
                    .weight(updatedProfile.getWeight())
                    .bmi(updatedProfile.getBmi())
                    .date(today)
                    .build());
        }

        return mapToProfileResponse(updatedProfile);
    }

    // REQUEST PASSWORD RESET
    @Override
    public String requestPasswordReset(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No account found for: " + email
                        )
                );

        // DELETE OLD TOKENS
        passwordResetTokenRepository.deleteByUserId(user.getId());

        // GENERATE 6-DIGIT OTP TOKEN
        String rawToken = String.valueOf((int)(Math.random() * 900000) + 100000);

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(rawToken)
                .expiresAt(LocalDateTime.now().plusHours(1))
                .used(false)
                .build();

        passwordResetTokenRepository.save(resetToken);

        // SEND EMAIL
        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setTo(email);
            mailMessage.setSubject("Bite-Bloom Password Reset OTP");
            mailMessage.setText("Hello,\n\nYour 6-digit password reset OTP code is: " + rawToken + "\n\nThis OTP is valid for 1 hour.\n\nBest regards,\nBite-Bloom Team");
            mailSender.send(mailMessage);
            System.out.println("OTP successfully sent to " + email);
        } catch (Exception e) {
            System.err.println("CRITICAL: Failed to send OTP email to " + email + ". Error: " + e.getMessage());
            System.out.println("OTP CODE FOR MANUAL TEST: " + rawToken);
        }

        return rawToken;
    }

    // RESET PASSWORD
    @Override
    public void resetPassword(String token,
                              String newPassword) {

        PasswordResetToken resetToken =
                passwordResetTokenRepository
                        .findByTokenAndUsedFalse(token)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Invalid or expired reset token"
                                )
                        );

        if (resetToken.isExpired()) {
            throw new RuntimeException("Reset token has expired");
        }

        User user = resetToken.getUser();

        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);

        resetToken.setUsed(true);

        passwordResetTokenRepository.save(resetToken);
    }

    // GET ALL USERS
    @Override
    public List<UserDTO> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(user -> {
                    String activeGoal = goalRepository.findByUserIdAndStatus(user.getId(), "ACTIVE")
                            .map(g -> {
                                String type = g.getGoalType();
                                if (type == null) return "";
                                String[] parts = type.split("_");
                                StringBuilder sb = new StringBuilder();
                                for (String p : parts) {
                                    if (p.length() > 0) {
                                        sb.append(Character.toUpperCase(p.charAt(0)))
                                          .append(p.substring(1).toLowerCase())
                                          .append(" ");
                                    }
                                }
                                return sb.toString().trim();
                            })
                            .orElse("");
                    
                    var profileOpt = userProfileRepository.findByUserId(user.getId());
                    double weight = profileOpt.map(p -> p.getWeight()).orElse(0.0);
                    double height = profileOpt.map(p -> p.getHeight()).orElse(0.0);
                    double bmiVal = profileOpt.map(p -> p.getBmi()).orElse(0.0);
                    int age = profileOpt.map(p -> p.getAge()).orElse(0);
                    double startingWeight = profileOpt.map(p -> p.getStartingWeight()).orElse(0.0);
                    double targetWeight = profileOpt.map(p -> p.getTargetWeight()).orElse(0.0);
                    String bmiStr = bmiVal > 0 ? String.format("%.1f", bmiVal) : "0.0";

                    boolean subscribed = false;
                    String planId = null;
                    String subData = user.getSubscriptionData();
                    if (subData != null) {
                        try {
                            org.json.JSONObject json = new org.json.JSONObject(subData);
                            subscribed = json.optBoolean("active", false);
                            if (subscribed) {
                                planId = json.optString("planId", null);
                            }
                        } catch (Exception e) {
                            // ignore
                        }
                    }

                    return UserDTO.builder()
                            .id(user.getId())
                            .username(user.getUsername())
                            .email(user.getEmail())
                            .role(user.getRole())
                            .blocked(user.isBlocked())
                            .activeGoal(activeGoal)
                            .weight(weight)
                            .height(height)
                            .bmi(bmiStr)
                            .age(age)
                            .startingWeight(startingWeight)
                            .targetWeight(targetWeight)
                            .createdAt(user.getCreatedAt())
                            .lastSeen(user.getLastSeen())
                            .condition(profileOpt.map(p -> p.getHealthCondition()).filter(c -> c != null && !c.trim().isEmpty()).orElse("None"))
                            .subscribed(subscribed)
                            .planId(planId)
                            .build();
                })
                .collect(Collectors.toList());
    }

    // BLOCK / UNBLOCK USER
    @Override
    public UserDTO toggleBlockUser(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with id: " + id
                        )
                );

        user.setBlocked(!user.isBlocked());

        User savedUser = userRepository.save(user);

        return UserDTO.builder()
                .id(savedUser.getId())
                .username(savedUser.getUsername())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .blocked(savedUser.isBlocked())
                .build();
    }

    // DELETE USER
    @Override
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with id: " + id
                        )
                );

        // 1. Delete associated profile
        userProfileRepository.findByUserId(id).ifPresent(userProfileRepository::delete);

        // 2. Delete associated password reset tokens
        passwordResetTokenRepository.deleteByUserId(id);

        // 3. Delete user goals
        List<Goal> goals = goalRepository.findByUserIdOrderByStartDateDesc(id);
        if (goals != null && !goals.isEmpty()) {
            goalRepository.deleteAll(goals);
        }

        // 4. Delete user weight logs
        List<WeightLog> weightLogs = weightLogRepository.findByUserIdOrderByDateAsc(id);
        if (weightLogs != null && !weightLogs.isEmpty()) {
            weightLogRepository.deleteAll(weightLogs);
        }

        // 5. Delete user calorie logs
        List<CalorieLog> calorieLogs = calorieLogRepository.findByUserId(id);
        if (calorieLogs != null && !calorieLogs.isEmpty()) {
            calorieLogRepository.deleteAll(calorieLogs);
        }

        // 6. Delete user water logs
        List<WaterLog> waterLogs = waterLogRepository.findByUserIdOrderByDateDesc(id);
        if (waterLogs != null && !waterLogs.isEmpty()) {
            waterLogRepository.deleteAll(waterLogs);
        }

        // 7. Delete appointments
        List<Appointment> appointments = appointmentRepository.findByUserId(id);
        if (appointments != null && !appointments.isEmpty()) {
            appointmentRepository.deleteAll(appointments);
        }

        // 8. Delete user
        userRepository.delete(user);
    }

    // MAP ENTITY TO RESPONSE
    private UserProfileResponse mapToProfileResponse(UserProfile profile) {

        return UserProfileResponse.builder()
                .profileId(profile.getId())
                .userId(profile.getUser().getId())
                .username(profile.getUser().getUsername())
                .email(profile.getUser().getEmail())
                .age(profile.getAge())
                .gender(profile.getGender())
                .height(profile.getHeight())
                .weight(profile.getWeight())
                .startingWeight(profile.getStartingWeight() != null ? profile.getStartingWeight() : 0.0)
                .targetWeight(profile.getTargetWeight())
                .activityLevel(profile.getActivityLevel())
                .bmi(profile.getBmi())
                .targetCalories(profile.getTargetCalories())
                .profileImage(profile.getProfileImage())
                .phoneNumber(profile.getPhoneNumber())
                .location(profile.getLocation())
                .healthCondition(profile.getHealthCondition())
                .build();
    }

    @Override
    public UserProfileResponse uploadProfileImage(String username, String base64Image) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));

        UserProfile profile = userProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> UserProfile.builder().user(user).build());

        profile.setProfileImage(base64Image);
        UserProfile saved = userProfileRepository.save(profile);
        return mapToProfileResponse(saved);
    }

    @Override
    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Incorrect current password");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        User updatedUser = userRepository.save(user);
        System.out.println("[CONSOLE LOG] Password Changed for User: " + updatedUser.getEmail() + " (Oracle DB)");
        System.out.println("  - New Encrypted Password in DB: " + updatedUser.getPassword());
    }

    @Override
    public AuthResponse googleLoginSimulate(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        if (user.isBlocked()) {
            throw new RuntimeException("User account is blocked. Please contact support.");
        }

        org.springframework.security.core.Authentication authentication = new UsernamePasswordAuthenticationToken(
                user.getUsername(),
                null,
                java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority(user.getRole()))
        );

        String jwt = tokenProvider.generateToken(authentication);

        System.out.println("[CONSOLE LOG] Google SSO Simulated Login: " + user.getEmail() + " (Oracle DB)");

        return AuthResponse.builder()
                .token(jwt)
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .userId(user.getId())
                .build();
    }
}