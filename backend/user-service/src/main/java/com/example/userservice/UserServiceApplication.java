package com.example.userservice;

import com.example.userservice.entity.User;
import com.example.userservice.entity.UserProfile;
import com.example.userservice.entity.WeightLog;
import com.example.userservice.entity.CalorieLog;
import com.example.userservice.repository.UserProfileRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.repository.WeightLogRepository;
import com.example.userservice.repository.CalorieLogRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDate;

@SpringBootApplication
public class UserServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(UserServiceApplication.class, args);
    }

    @Bean
    public CommandLineRunner seedDatabase(UserRepository userRepository,
                                         UserProfileRepository userProfileRepository,
                                         WeightLogRepository weightLogRepository,
                                         CalorieLogRepository calorieLogRepository,
                                         PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByUsername("user")) {
                User user = User.builder()
                        .username("user")
                        .email("user@bitebloom.com")
                        .password(passwordEncoder.encode("password123"))
                        .role("ROLE_USER")
                        .blocked(false)
                        .build();
                User savedUser = userRepository.save(user);

                UserProfile profile = UserProfile.builder()
                        .user(savedUser)
                        .age(28)
                        .gender("MALE")
                        .height(178)
                        .weight(75)
                        .targetWeight(70)
                        .activityLevel("MODERATELY_ACTIVE")
                        .build();
                profile.calculateBmiAndCalories();
                userProfileRepository.save(profile);
                
                System.out.println(">>> User Service seeded successfully with username: 'user', password: 'password123'");
            }

            User user = userRepository.findByUsername("user").orElse(null);
            if (user != null) {
                // Delete existing logs to ensure clean and updated seeding
                weightLogRepository.deleteAll(weightLogRepository.findByUserIdOrderByDateAsc(user.getId()));
                calorieLogRepository.deleteAll(calorieLogRepository.findByUserId(user.getId()));

                // Seed monthly weight logs from March to May 2026
                weightLogRepository.save(WeightLog.builder().user(user).weight(78.5).bmi(24.8).date(LocalDate.of(2026, 3, 1)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(78.0).bmi(24.6).date(LocalDate.of(2026, 3, 8)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(77.5).bmi(24.5).date(LocalDate.of(2026, 3, 15)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(77.2).bmi(24.4).date(LocalDate.of(2026, 4, 1)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(76.5).bmi(24.1).date(LocalDate.of(2026, 4, 15)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(76.0).bmi(24.0).date(LocalDate.of(2026, 5, 1)).build());
                weightLogRepository.save(WeightLog.builder().user(user).weight(75.6).bmi(23.9).date(LocalDate.of(2026, 5, 15)).build());

                // Seed June daily logs (June 1st to 8th)
                for (int day = 1; day <= 8; day++) {
                    LocalDate d = LocalDate.of(2026, 6, day);
                    double w = 75.5 - (day * 0.1); // weight goes from 75.4 down to 74.7
                    double bmi = 23.8 - (day * 0.03);
                    weightLogRepository.save(WeightLog.builder().user(user).weight(w).bmi(bmi).date(d).build());
                }
                System.out.println(">>> Seeded weight logs for user: 'user'");

                // Seed calorie logs for the monthly log dates
                LocalDate[] dates = {
                    LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 8), LocalDate.of(2026, 3, 15),
                    LocalDate.of(2026, 4, 1), LocalDate.of(2026, 4, 15),
                    LocalDate.of(2026, 5, 1), LocalDate.of(2026, 5, 15)
                };
                for (LocalDate d : dates) {
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Oatmeal").calories(500).mealType("BREAKFAST").build());
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Chicken Salad").calories(700).mealType("LUNCH").build());
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Baked Fish").calories(600).mealType("DINNER").build());
                }

                // Seed daily calorie logs for June 1st to 8th
                for (int day = 1; day <= 8; day++) {
                    LocalDate d = LocalDate.of(2026, 6, day);
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Oatmeal").calories(500).mealType("BREAKFAST").build());
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Chicken Salad").calories(700).mealType("LUNCH").build());
                    calorieLogRepository.save(CalorieLog.builder().user(user).date(d).foodName("Baked Fish").calories(600).mealType("DINNER").build());
                }
                System.out.println(">>> Seeded calorie logs for user: 'user'");
            }

            // Distribute registration dates to make monthly health trend chart dynamic
            java.util.List<User> allUsers = userRepository.findAll();
            for (User u : allUsers) {
                // Preserve newly registered users in June 2026 or later
                if (u.getId() >= 71) {
                    if (u.getCreatedAt() == null || u.getCreatedAt().getYear() < 2026 || u.getCreatedAt().getMonthValue() < 6) {
                        u.setCreatedAt(java.time.LocalDateTime.of(2026, 6, 1, 10, 0, 0).plusHours(u.getId() % 12));
                        userRepository.save(u);
                    }
                    continue;
                }
                
                int offset = (int) (u.getId() % 6);
                // Ensure seeded users do not fall into June 2026 (current month)
                if (offset == 0) {
                    offset = 1; // Force May 2026 or earlier
                }
                u.setCreatedAt(java.time.LocalDateTime.now().minusMonths(offset).minusDays(u.getId() % 28));
                userRepository.save(u);
            }
        };
    }
}
