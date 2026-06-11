package com.bitebloom.admindietician.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {

    @NotBlank
    private String username;

    @NotBlank
    private String password;

    public String getPassword() {
        return com.bitebloom.admindietician.util.EncryptionUtil.decrypt(this.password);
    }

    public String getRawPassword() {
        return this.password;
    }
}
