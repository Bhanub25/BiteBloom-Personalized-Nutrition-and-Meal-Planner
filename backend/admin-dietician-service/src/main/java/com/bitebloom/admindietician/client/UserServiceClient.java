package com.bitebloom.admindietician.client;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class UserServiceClient {

    private final RestTemplate restTemplate;

    @Value("${user.service.url}")
    private String userServiceUrl;

    public Map<String, Object> getUserStats(String bearerToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                userServiceUrl + "/api/admin/stats",
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<>() {});

        if (response.getBody() == null || response.getBody().get("data") == null) {
            return Map.of("totalUsers", 0L, "activeUsers", 0L);
        }
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        return data;
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getAllUsers(String bearerToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                userServiceUrl + "/api/admin/users",
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<>() {});

        if (response.getBody() == null) {
            return List.of();
        }
        return (List<Map<String, Object>>) response.getBody().get("data");
    }

    public void blockUser(String bearerToken, Long userId, boolean active) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        headers.set("Content-Type", "application/json");
        HttpEntity<Map<String, Boolean>> entity = new HttpEntity<>(Map.of("active", active), headers);

        restTemplate.exchange(
                userServiceUrl + "/api/admin/users/" + userId + "/status",
                HttpMethod.PATCH,
                entity,
                Void.class);
    }

    public void deleteUser(String bearerToken, Long userId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        restTemplate.exchange(
                userServiceUrl + "/api/admin/users/" + userId,
                HttpMethod.DELETE,
                entity,
                Void.class);
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getAppointments(String bearerToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                userServiceUrl + "/api/admin/appointments",
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<>() {});

        if (response.getBody() == null) {
            return List.of();
        }
        return (List<Map<String, Object>>) response.getBody().get("data");
    }

    public Map<String, Object> updateAppointmentStatus(String bearerToken, Long id, String status) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        headers.set("Content-Type", "application/json");
        HttpEntity<Map<String, String>> entity = new HttpEntity<>(Map.of("status", status), headers);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                userServiceUrl + "/api/admin/appointments/" + id + "/status",
                HttpMethod.PATCH,
                entity,
                new ParameterizedTypeReference<>() {});

        return response.getBody();
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getUserMe(String bearerToken) {
        if (bearerToken == null) return null;
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken.replace("Bearer ", ""));
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        try {
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    userServiceUrl + "/api/users/me",
                    HttpMethod.GET,
                    entity,
                    new ParameterizedTypeReference<>() {});
            return response.getBody();
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }
}
