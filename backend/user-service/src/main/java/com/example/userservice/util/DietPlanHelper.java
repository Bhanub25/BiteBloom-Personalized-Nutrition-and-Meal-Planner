package com.example.userservice.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import java.util.List;
import java.util.Map;

@Component
public class DietPlanHelper {

    @Value("${admin.service.url}")
    private String adminServiceUrl;

    public int getDietPlanCalories(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return 0;
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", authHeader);
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    adminServiceUrl + "/api/common/diet-plans/my",
                    HttpMethod.GET,
                    entity,
                    Map.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Object dataObj = response.getBody().get("data");
                if (dataObj instanceof List) {
                    List<?> list = (List<?>) dataObj;
                    for (Object item : list) {
                        if (item instanceof Map) {
                            Map<?, ?> planMap = (Map<?, ?>) item;
                            Object status = planMap.get("status");
                            Object dailyCalories = planMap.get("dailyCalories");
                            if (dailyCalories != null) {
                                int calories = Integer.parseInt(dailyCalories.toString());
                                if (calories > 0) {
                                    if ("ACTIVE".equals(status)) {
                                        return calories;
                                    }
                                }
                            }
                        }
                    }
                    if (!list.isEmpty() && list.get(0) instanceof Map) {
                        Map<?, ?> planMap = (Map<?, ?>) list.get(0);
                        Object dailyCalories = planMap.get("dailyCalories");
                        if (dailyCalories != null) {
                            return Integer.parseInt(dailyCalories.toString());
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to fetch dietician diet plan calories: " + e.getMessage());
        }
        return 0;
    }
}
