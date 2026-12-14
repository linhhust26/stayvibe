package com.stayvibe.booking.payment;

import com.stayvibe.booking.entity.PaymentMethod;

import java.math.BigDecimal;

public record PaymentRequest(
        String bookingCode,
        PaymentMethod paymentMethod,
        BigDecimal amount,
        String currency,
        String cardholderName,
        String cardLastFourDigits
) {
}
