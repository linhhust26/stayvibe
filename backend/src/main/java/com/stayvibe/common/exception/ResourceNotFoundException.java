package com.stayvibe.common.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String resourceName, String fieldName, Object fieldValue) {
        super("Không tìm thấy %s với %s = '%s'".formatted(resourceName, fieldName, fieldValue));
    }
}
