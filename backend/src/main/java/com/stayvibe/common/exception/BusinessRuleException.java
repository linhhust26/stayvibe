package com.stayvibe.common.exception;

/**
 * Yêu cầu hợp lệ về cú pháp nhưng vi phạm quy tắc nghiệp vụ (ngày lưu trú, sức chứa...). Trả về HTTP 400.
 */
public class BusinessRuleException extends RuntimeException {

    private final String errorCode;

    public BusinessRuleException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
