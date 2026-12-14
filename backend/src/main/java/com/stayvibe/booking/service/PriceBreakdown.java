package com.stayvibe.booking.service;

import java.math.BigDecimal;

public record PriceBreakdown(
        BigDecimal nightlyRate,
        int numberOfNights,
        int numberOfRooms,
        BigDecimal subtotalAmount,
        BigDecimal serviceChargeAmount,
        BigDecimal valueAddedTaxAmount,
        BigDecimal totalAmount
) {
}
