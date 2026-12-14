package com.stayvibe.booking.service;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Tính giá theo thông lệ khách sạn Việt Nam "giá ++": phí dịch vụ 5% trên tiền phòng,
 * sau đó VAT 8% trên (tiền phòng + phí dịch vụ). Làm tròn tới đồng.
 * Đây là nguồn sự thật duy nhất về giá – frontend chỉ hiển thị kết quả từ API báo giá.
 */
@Component
public class PricingCalculator {

    public static final BigDecimal SERVICE_CHARGE_RATE = new BigDecimal("0.05");
    public static final BigDecimal VALUE_ADDED_TAX_RATE = new BigDecimal("0.08");

    public PriceBreakdown calculate(BigDecimal nightlyRate, int numberOfNights, int numberOfRooms) {
        BigDecimal subtotalAmount = nightlyRate
                .multiply(BigDecimal.valueOf(numberOfNights))
                .multiply(BigDecimal.valueOf(numberOfRooms))
                .setScale(0, RoundingMode.HALF_UP);
        BigDecimal serviceChargeAmount = subtotalAmount.multiply(SERVICE_CHARGE_RATE).setScale(0, RoundingMode.HALF_UP);
        BigDecimal valueAddedTaxAmount = subtotalAmount.add(serviceChargeAmount)
                .multiply(VALUE_ADDED_TAX_RATE)
                .setScale(0, RoundingMode.HALF_UP);
        BigDecimal totalAmount = subtotalAmount.add(serviceChargeAmount).add(valueAddedTaxAmount);

        return new PriceBreakdown(
                nightlyRate.setScale(0, RoundingMode.HALF_UP),
                numberOfNights,
                numberOfRooms,
                subtotalAmount,
                serviceChargeAmount,
                valueAddedTaxAmount,
                totalAmount
        );
    }
}
