package com.stayvibe.hotel.entity;

/**
 * Vòng đời của một khách sạn trên sàn: vendor tạo (DRAFT) → gửi duyệt (PENDING_APPROVAL)
 * → admin duyệt (ACTIVE) hoặc từ chối (REJECTED); có thể tạm ngưng (SUSPENDED).
 */
public enum HotelStatus {
    DRAFT,
    PENDING_APPROVAL,
    ACTIVE,
    REJECTED,
    SUSPENDED
}
