package com.stayvibe.user.entity;

/**
 * Vai trò người dùng trong hệ thống.
 * CUSTOMER: khách đặt phòng; VENDOR: chủ chuỗi/chủ khách sạn;
 * STAFF: nhân viên vận hành tại một chi nhánh; ADMIN: quản trị sàn.
 */
public enum UserRole {
    CUSTOMER,
    VENDOR,
    STAFF,
    ADMIN
}
