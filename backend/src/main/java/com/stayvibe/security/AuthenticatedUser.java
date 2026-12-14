package com.stayvibe.security;

import com.stayvibe.user.entity.UserRole;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.EnumSet;
import java.util.Locale;
import java.util.Set;

/**
 * Góc nhìn gọn của người gọi API, trích từ JWT Keycloak: subject, email và tập role nghiệp vụ.
 */
public record AuthenticatedUser(String subject, String email, boolean emailVerified, String fullName, Set<UserRole> roles) {

    public static AuthenticatedUser from(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)) {
            throw new IllegalStateException("Yêu cầu chưa được xác thực bằng JWT");
        }
        Jwt jwt = jwtAuthentication.getToken();
        Set<UserRole> roles = EnumSet.noneOf(UserRole.class);
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            String name = authority.getAuthority();
            if (name.startsWith(Roles.PREFIX)) {
                try {
                    roles.add(UserRole.valueOf(name.substring(Roles.PREFIX.length())));
                } catch (IllegalArgumentException ignored) {
                    // authority không phải role nghiệp vụ
                }
            }
        }
        String email = jwt.getClaimAsString("email");
        String fullName = jwt.getClaimAsString("name");
        return new AuthenticatedUser(
                jwt.getSubject(),
                email == null ? null : email.trim().toLowerCase(Locale.ROOT),
                Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified")),
                fullName != null ? fullName : jwt.getClaimAsString("preferred_username"),
                roles);
    }

    public boolean hasRole(UserRole role) {
        return roles.contains(role);
    }

    /**
     * Role "cao nhất" để lưu vào bảng users (dữ liệu báo cáo/tra cứu); nguồn sự thật vẫn là Keycloak.
     */
    public UserRole primaryRole() {
        for (UserRole candidate : new UserRole[]{UserRole.ADMIN, UserRole.VENDOR, UserRole.STAFF, UserRole.CUSTOMER}) {
            if (roles.contains(candidate)) {
                return candidate;
            }
        }
        return UserRole.CUSTOMER;
    }
}
