package com.bitebloom.admindietician.service;

import com.bitebloom.admindietician.client.UserServiceClient;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.Report;
import com.bitebloom.admindietician.entity.Article;
import com.bitebloom.admindietician.repository.AnalyticsRepository;
import com.bitebloom.admindietician.repository.DietPlanRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.repository.ReportRepository;
import com.bitebloom.admindietician.repository.ArticleRepository;
import com.bitebloom.admindietician.repository.ChatMessageRepository;
import com.bitebloom.admindietician.repository.AdminNotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserServiceClient userServiceClient;
    private final DieticianRepository dieticianRepository;
    private final DietPlanRepository dietPlanRepository;
    private final ReportRepository reportRepository;
    private final AnalyticsRepository analyticsRepository;
    private final ArticleRepository articleRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminNotificationRepository adminNotificationRepository;

    // ================= DASHBOARD =================
    public Map<String, Object> getDashboard(String bearerToken) {
        Map<String, Object> dashboard = new HashMap<>();

        try {
            Map<String, Object> userStats = userServiceClient.getUserStats(bearerToken);
            if (userStats != null) {
                dashboard.putAll(userStats);
            }
        } catch (Exception e) {
            dashboard.put("totalUsers", 0);
            dashboard.put("activeUsers", 0);
            dashboard.put("blockedUsers", 0);
            System.out.println("Error fetching user stats: " + e.getMessage());
        }

        dashboard.put("totalDieticians", dieticianRepository.count());
        dashboard.put("activeDieticians", dieticianRepository.findByActive(true).size());
        dashboard.put("totalDietPlans", dietPlanRepository.count());
        dashboard.put("totalReports", reportRepository.count());
        dashboard.put("analyticsRecords", analyticsRepository.count());
        dashboard.put("unreadMessages", chatMessageRepository.countByReadFalse());

        return dashboard;
    }

    // ================= USERS =================
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getUsers(String bearerToken) {
        try {
            Object response = userServiceClient.getAllUsers(bearerToken);
            if (response instanceof List<?>) {
                return (List<Map<String, Object>>) response;
            }
            if (response instanceof Map<?, ?> responseMap) {
                Object data = responseMap.get("data");
                if (data instanceof List<?>) {
                    return (List<Map<String, Object>>) data;
                }
            }
            return Collections.emptyList();
        } catch (Exception e) {
            System.out.println("Error fetching users: " + e.getMessage());
            return Collections.emptyList();
        }
    }

    // ================= BLOCK USER =================
    public void blockUser(String bearerToken, Long userId, boolean active) {
        try {
            // Find the user's email first if they are being blocked (active == false)
            String userEmail = null;
            if (!active) {
                try {
                    List<Map<String, Object>> allUsers = getUsers(bearerToken);
                    for (Map<String, Object> u : allUsers) {
                        Object idObj = u.get("id");
                        if (idObj != null && String.valueOf(idObj).equals(String.valueOf(userId))) {
                            userEmail = (String) u.get("email");
                            break;
                        }
                    }
                } catch (Exception ex) {
                    System.out.println("Failed to fetch user email before blocking: " + ex.getMessage());
                }
            }

            // Call user-service to block/unblock the user
            userServiceClient.blockUser(bearerToken, userId, active);

            // If we found the user's email and they are being blocked, remove from all dieticians
            if (!active && userEmail != null && !userEmail.trim().isEmpty()) {
                String emailToSearch = userEmail.trim().toLowerCase();
                List<Dietician> dieticians = dieticianRepository.findAll();
                for (Dietician d : dieticians) {
                    List<String> assigned = d.getAssignedUserIds();
                    if (assigned != null && !assigned.isEmpty()) {
                        boolean modified = false;
                        java.util.List<String> mutableAssigned = new java.util.ArrayList<>(assigned);
                        java.util.Iterator<String> it = mutableAssigned.iterator();
                        while (it.hasNext()) {
                            String email = it.next();
                            if (email != null && email.trim().toLowerCase().equals(emailToSearch)) {
                                it.remove();
                                modified = true;
                            }
                        }
                        if (modified) {
                            d.setAssignedUserIds(mutableAssigned);
                            d.setClients(mutableAssigned.size());
                            dieticianRepository.save(d);
                        }
                    }
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to block/unblock user: " + e.getMessage());
        }
    }

    // ================= DELETE USER =================
    public void deleteUser(String bearerToken, Long userId) {
        try {
            // Find the user's email first
            String userEmail = null;
            try {
                List<Map<String, Object>> allUsers = getUsers(bearerToken);
                for (Map<String, Object> u : allUsers) {
                    Object idObj = u.get("id");
                    if (idObj != null && String.valueOf(idObj).equals(String.valueOf(userId))) {
                        userEmail = (String) u.get("email");
                        break;
                    }
                }
            } catch (Exception ex) {
                System.out.println("Failed to fetch user email before deletion: " + ex.getMessage());
            }

            // Call user-service to delete the user
            userServiceClient.deleteUser(bearerToken, userId);

            // If we found the user's email, remove it from all dieticians
            if (userEmail != null && !userEmail.trim().isEmpty()) {
                String emailToSearch = userEmail.trim().toLowerCase();
                List<Dietician> dieticians = dieticianRepository.findAll();
                for (Dietician d : dieticians) {
                    List<String> assigned = d.getAssignedUserIds();
                    if (assigned != null && !assigned.isEmpty()) {
                        boolean modified = false;
                        java.util.List<String> mutableAssigned = new java.util.ArrayList<>(assigned);
                        java.util.Iterator<String> it = mutableAssigned.iterator();
                        while (it.hasNext()) {
                            String email = it.next();
                            if (email != null && email.trim().toLowerCase().equals(emailToSearch)) {
                                it.remove();
                                modified = true;
                            }
                        }
                        if (modified) {
                            d.setAssignedUserIds(mutableAssigned);
                            d.setClients(mutableAssigned.size());
                            dieticianRepository.save(d);
                        }
                    }
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to delete user: " + e.getMessage());
        }
    }

    // ================= REPORTS =================
    public List<Report> getReports() {
        return reportRepository.findAll();
    }

    public Report createReport(Report report) {
        return reportRepository.save(report);
    }

    public Report updateReport(String id, Report reportData) {
        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Report not found: " + id));
        if (reportData.getStatus() != null) {
            report.setStatus(reportData.getStatus());
        }
        if (reportData.getDownloads() > 0) {
            report.setDownloads(reportData.getDownloads());
        }
        return reportRepository.save(report);
    }

    // ================= DIETICIANS =================
    public List<Dietician> getDieticians() {
        return dieticianRepository.findAll();
    }

    public Dietician createDietician(Dietician dietician) {
        if (dietician.getPassword() == null || dietician.getPassword().trim().isEmpty()) {
            dietician.setPassword("diet123");
        }
        dietician.setPassword(passwordEncoder.encode(dietician.getPassword()));
        if (dietician.getRating() == null) {
            dietician.setRating(5.0);
        }
        if (dietician.getStatus() == null) {
            dietician.setStatus("Active");
        }
        dietician.setRole("ROLE_DIETICIAN");
        dietician.setActive(true);
        if (dietician.getImageUrl() == null || dietician.getImageUrl().trim().isEmpty()) {
            dietician.setImageUrl("https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=80&w=1200");
        }
        return dieticianRepository.save(dietician);
    }

    public Dietician updateDietician(String id, Dietician dieticianData) {
        Dietician dietician = dieticianRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dietician not found: " + id));
        
        if (dieticianData.getName() != null) dietician.setName(dieticianData.getName());
        if (dieticianData.getEmail() != null) dietician.setEmail(dieticianData.getEmail());
        if (dieticianData.getSpecialty() != null) dietician.setSpecialty(dieticianData.getSpecialty());
        if (dieticianData.getStatus() != null) dietician.setStatus(dieticianData.getStatus());
        if (dieticianData.getImageUrl() != null) dietician.setImageUrl(dieticianData.getImageUrl());
        
        return dieticianRepository.save(dietician);
    }

    public void deleteDietician(String id) {
        if (!dieticianRepository.existsById(id)) {
            throw new RuntimeException("Dietician not found: " + id);
        }
        dieticianRepository.deleteById(id);
    }

    public Dietician assignPatients(String id, List<String> userEmails) {
        Dietician dietician = dieticianRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dietician not found: " + id));
        dietician.setAssignedUserIds(userEmails);
        dietician.setClients(userEmails.size());

        // Automatically dismiss subscription notifications for newly assigned patients
        if (userEmails != null) {
            for (String email : userEmails) {
                if (email != null) {
                    adminNotificationRepository.findByUserEmailAndDismissedFalse(email.trim()).forEach(n -> {
                        n.setDismissed(true);
                        adminNotificationRepository.save(n);
                    });
                }
            }
        }

        return dieticianRepository.save(dietician);
    }

    // ================= ARTICLES =================
    public Article createKeyArticle(Article article) {
        if (article.getCategoryColor() == null) {
            article.setCategoryColor("bg-orange-500");
        }
        return articleRepository.save(article);
    }

    public void deleteArticle(String id) {
        if (!articleRepository.existsById(id)) {
            throw new RuntimeException("Article not found: " + id);
        }
        articleRepository.deleteById(id);
    }
}