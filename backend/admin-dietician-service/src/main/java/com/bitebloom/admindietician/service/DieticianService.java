package com.bitebloom.admindietician.service;

import com.bitebloom.admindietician.client.UserServiceClient;
import com.bitebloom.admindietician.dto.request.NutritionRecommendationRequest;
import com.bitebloom.admindietician.dto.request.ProgressRequest;
import com.bitebloom.admindietician.entity.Analytics;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.NutritionRecommendation;
import com.bitebloom.admindietician.exception.ResourceNotFoundException;
import com.bitebloom.admindietician.repository.AnalyticsRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.repository.NutritionRecommendationRepository;
import com.bitebloom.admindietician.repository.ChatMessageRepository;
import com.bitebloom.admindietician.security.AccountPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DieticianService {

    private final DieticianRepository dieticianRepository;
    private final NutritionRecommendationRepository recommendationRepository;
    private final AnalyticsRepository analyticsRepository;
    private final UserServiceClient userServiceClient;
    private final ChatMessageRepository chatMessageRepository;

    private AccountPrincipal currentAccount() {
        return (AccountPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    public Dietician getProfile() {
        return dieticianRepository.findById(currentAccount().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Dietician not found"));
    }

    public List<Map<String, Object>> getAppointments(String bearerToken) {
        return userServiceClient.getAppointments(bearerToken);
    }

    public Map<String, Object> updateAppointmentStatus(String bearerToken, Long id, String status) {
        return userServiceClient.updateAppointmentStatus(bearerToken, id, status);
    }

    public NutritionRecommendation addRecommendation(NutritionRecommendationRequest request) {
        NutritionRecommendation rec = NutritionRecommendation.builder()
                .userId(request.getUserId())
                .userName(request.getUserName())
                .dieticianId(currentAccount().getId())
                .title(request.getTitle())
                .recommendation(request.getRecommendation())
                .category(request.getCategory())
                .build();
        return recommendationRepository.save(rec);
    }

    public List<NutritionRecommendation> getRecommendations() {
        return recommendationRepository.findByDieticianId(currentAccount().getId());
    }

    public Analytics trackProgress(ProgressRequest request) {
        Analytics analytics = Analytics.builder()
                .type("PROGRESS")
                .recordDate(LocalDate.now())
                .userId(request.getUserId())
                .dieticianId(currentAccount().getId())
                .metrics(request.getMetrics() != null ? request.getMetrics() : new HashMap<>())
                .build();
        return analyticsRepository.save(analytics);
    }

    public List<Analytics> getProgressForUser(String userId) {
        return analyticsRepository.findByUserId(userId);
    }

    public Map<String, Object> getDashboard(String bearerToken) {
        String dieticianId = currentAccount().getId();
        Dietician profile = getProfile();
        
        List<Map<String, Object>> appointments = getAppointments(bearerToken);
        long todayAppts = 0;
        try {
            LocalDate today = LocalDate.now();
            for (Map<String, Object> appt : appointments) {
                // Check if appointment is for this dietician and status is APPROVED and date is today
                String apptDieticianId = (String) appt.get("dieticianId");
                String apptStatus = (String) appt.get("status");
                if (dieticianId.equals(apptDieticianId) && "APPROVED".equalsIgnoreCase(apptStatus)) {
                    Object dateObj = appt.get("appointmentDate");
                    if (dateObj != null) {
                        String dateStr = dateObj.toString().split("T")[0];
                        if (today.toString().equals(dateStr)) {
                            todayAppts++;
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.out.println("Error filtering today appointments: " + e.getMessage());
        }

        long unreadCount = chatMessageRepository.findByReceiverEmailAndReadFalse(profile.getEmail()).size();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("profile", profile);
        dashboard.put("appointments", appointments);
        dashboard.put("recommendations", recommendationRepository.findByDieticianId(dieticianId).size());
        dashboard.put("analytics", analyticsRepository.findByDieticianId(dieticianId).size());
        dashboard.put("totalClients", profile.getAssignedUserIds().size());
        dashboard.put("unreadMessages", unreadCount);
        dashboard.put("appointmentsTodayCount", todayAppts);
        
        return dashboard;
    }
}
