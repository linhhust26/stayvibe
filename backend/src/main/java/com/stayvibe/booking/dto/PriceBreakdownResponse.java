package com.stayvibe.booking.dto;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.booking.service.PriceBreakdown;

import java.math.BigDecimal;

public record PriceBreakdownResponse(
        BigDecimal nightlyRate,
        int numberOfNights,
        int numberOfRooms,
        BigDecimal subtotalAmount,
        BigDecimal serviceChargeAmount,
        BigDecimal valueAddedTaxAmount,
        BigDecimal totalAmount,
        String currency
) {

    public static PriceBreakdownResponse from(PriceBreakdown priceBreakdown) {
        return new PriceBreakdownResponse(
                priceBreakdown.nightlyRate(),
                priceBreakdown.numberOfNights(),
                priceBreakdown.numberOfRooms(),
                priceBreakdown.subtotalAmount(),
                priceBreakdown.serviceChargeAmount(),
                priceBreakdown.valueAddedTaxAmount(),
                priceBreakdown.totalAmount(),
                "VND"
        );
    }

    public static PriceBreakdownResponse fromBooking(Booking booking) {
        return new PriceBreakdownResponse(
                booking.getNightlyRate(),
                booking.getNumberOfNights(),
                booking.getNumberOfRooms(),
                booking.getSubtotalAmount(),
                booking.getServiceChargeAmount(),
                booking.getValueAddedTaxAmount(),
                booking.getTotalAmount(),
                booking.getCurrency()
        );
    }
}
