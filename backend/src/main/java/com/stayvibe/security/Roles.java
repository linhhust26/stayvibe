package com.stayvibe.security;

import com.stayvibe.user.entity.UserRole;

/**
 * Tên role dùng trong {@code hasRole(...)}/{@code @PreAuthorize}. Realm role trên Keycloak đặt tên
 * CUSTOMER / VENDOR / STAFF / ADMIN; {@link KeycloakJwtAuthenticationConverter} thêm tiền tố "ROLE_"
 * nên authority trong Spring Security là ROLE_CUSTOMER, ROLE_VENDOR, ROLE_STAFF, ROLE_ADMIN.
 */
public final class Roles {

    public static final String PREFIX = "ROLE_";

    public static final String CUSTOMER = "CUSTOMER";
    public static final String VENDOR = "VENDOR";
    public static final String STAFF = "STAFF";
    public static final String ADMIN = "ADMIN";

    public static final String ROLE_CUSTOMER = PREFIX + CUSTOMER;
    public static final String ROLE_VENDOR = PREFIX + VENDOR;
    public static final String ROLE_STAFF = PREFIX + STAFF;
    public static final String ROLE_ADMIN = PREFIX + ADMIN;

    private Roles() {
    }

    public static String authorityOf(UserRole role) {
        return PREFIX + role.name();
    }
}
