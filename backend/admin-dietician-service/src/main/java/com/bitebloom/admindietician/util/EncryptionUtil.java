package com.bitebloom.admindietician.util;

import java.util.Base64;

public class EncryptionUtil {

    private static final String KEY = "BiteBloomSecretKey";

    public static String decrypt(String encryptedData) {
        if (encryptedData == null) {
            return null;
        }
        try {
            byte[] decoded = Base64.getDecoder().decode(encryptedData);
            StringBuilder result = new StringBuilder();
            for (int i = 0; i < decoded.length; i++) {
                result.append((char) (decoded[i] ^ KEY.charAt(i % KEY.length())));
            }
            return result.toString();
        } catch (Exception e) {
            // If it is not base64 encoded or fails to decrypt, return original
            return encryptedData;
        }
    }
}
