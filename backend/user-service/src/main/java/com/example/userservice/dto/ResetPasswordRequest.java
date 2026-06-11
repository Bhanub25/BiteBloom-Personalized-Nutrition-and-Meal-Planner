// ResetPasswordRequest.java
package com.example.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResetPasswordRequest {
    @NotBlank
    private String token;

    @NotBlank @Size(min = 6, max = 100)
    private String newPassword;

    public String getNewPassword() {
        return com.example.userservice.util.EncryptionUtil.decrypt(this.newPassword);
    }

    public String getRawPassword() {
        return this.newPassword;
    }
}