package com.bitebloom.admindietician.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class AssignPlanRequest {

    @NotEmpty
    private List<String> userIds;
}
