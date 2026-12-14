package com.stayvibe.common.exception;

/**
 * Cổng thanh toán từ chối giao dịch. Trả về HTTP 402; giao dịch DB được rollback nên phòng không bị giữ.
 */
public class PaymentDeclinedException extends RuntimeException {

    public PaymentDeclinedException(String message) {
        super(message);
    }
}
