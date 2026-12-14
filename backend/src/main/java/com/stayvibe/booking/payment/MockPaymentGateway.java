package com.stayvibe.booking.payment;

import com.stayvibe.booking.entity.PaymentStatus;
import com.stayvibe.common.exception.PaymentDeclinedException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Cổng thanh toán giả lập cho môi trường phát triển.
 * <ul>
 *   <li>CREDIT_CARD / E_WALLET: thanh toán ngay (PAID). Thẻ có 4 số cuối "0002" bị từ chối – giống thẻ test của Stripe.</li>
 *   <li>BANK_TRANSFER / PAY_AT_HOTEL: chưa thu tiền (UNPAID).</li>
 * </ul>
 * Backend không bao giờ nhận số thẻ đầy đủ: khi tích hợp thật, frontend gửi thẳng thẻ tới cổng thanh toán
 * và chỉ chuyển token cho backend (chuẩn PCI DSS).
 */
@Slf4j
@Component
public class MockPaymentGateway implements PaymentGateway {

    static final String DECLINED_TEST_CARD_SUFFIX = "0002";

    @Override
    public PaymentResult processPayment(PaymentRequest paymentRequest) {
        return switch (paymentRequest.paymentMethod()) {
            case CREDIT_CARD -> {
                if (DECLINED_TEST_CARD_SUFFIX.equals(paymentRequest.cardLastFourDigits())) {
                    throw new PaymentDeclinedException("Thẻ của bạn bị ngân hàng từ chối. Vui lòng dùng thẻ khác hoặc phương thức khác.");
                }
                yield approve(paymentRequest);
            }
            case E_WALLET -> approve(paymentRequest);
            case BANK_TRANSFER, PAY_AT_HOTEL -> new PaymentResult(PaymentStatus.UNPAID, null);
        };
    }

    private PaymentResult approve(PaymentRequest paymentRequest) {
        String transactionReference = "MOCK-" + UUID.randomUUID().toString().substring(0, 13).toUpperCase();
        log.info("Thanh toán giả lập thành công {} {} cho đơn {}",
                paymentRequest.amount(), paymentRequest.currency(), paymentRequest.bookingCode());
        return new PaymentResult(PaymentStatus.PAID, transactionReference);
    }
}
