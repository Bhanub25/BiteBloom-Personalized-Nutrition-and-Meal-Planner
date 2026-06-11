package com.bitebloom.admindietician.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.Map;

@Data
public class ProgressRequest {

    @NotBlank
    private String userId;

    private Map<String, Object> metrics;
}
