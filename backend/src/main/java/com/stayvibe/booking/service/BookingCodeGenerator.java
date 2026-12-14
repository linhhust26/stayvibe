package com.stayvibe.booking.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Sinh mã đặt phòng dạng "SV-7K3M9QX2". Bảng chữ cái bỏ các ký tự dễ nhầm (0/O, 1/I/L),
 * 8 ký tự ngẫu nhiên từ 31 ký hiệu ≈ 8,5 × 10^11 tổ hợp – đủ để không đoán được.
 */
@Component
public class BookingCodeGenerator {

    private static final String ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    private static final int RANDOM_PART_LENGTH = 8;
    private static final String PREFIX = "SV-";

    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {
        StringBuilder codeBuilder = new StringBuilder(PREFIX);
        for (int characterIndex = 0; characterIndex < RANDOM_PART_LENGTH; characterIndex++) {
            codeBuilder.append(ALPHABET.charAt(secureRandom.nextInt(ALPHABET.length())));
        }
        return codeBuilder.toString();
    }
}
