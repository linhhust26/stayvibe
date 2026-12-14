package com.stayvibe.booking.payment;

/**
 * Trừu tượng hóa cổng thanh toán (VNPay, MoMo, Stripe...). Phase này dùng MockPaymentGateway.
 */
public interface PaymentGateway {

    /**
     * @throws com.stayvibe.common.exception.PaymentDeclinedException khi giao dịch bị từ chối
     */
    PaymentResult processPayment(PaymentRequest paymentRequest);
}
