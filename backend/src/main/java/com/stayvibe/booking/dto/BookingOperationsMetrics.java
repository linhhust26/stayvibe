package com.stayvibe.booking.dto;

public record BookingOperationsMetrics(Long total, Long pendingPayment, Long confirmed, Long checkedIn,
                                       Long arrivalsToday, Long departuresToday) {}
