package com.stayvibe.booking.payment;

import com.stayvibe.booking.entity.PaymentStatus;

public record PaymentResult(PaymentStatus paymentStatus, String transactionReference) {
}
