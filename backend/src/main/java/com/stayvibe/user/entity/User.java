package com.stayvibe.user.entity;

import com.stayvibe.common.entity.BaseEntity;
import com.stayvibe.hotel.entity.Hotel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "users",
        indexes = {
                @Index(name = "index_users_role", columnList = "role"),
                @Index(name = "index_users_assigned_hotel_id", columnList = "assigned_hotel_id"),
                @Index(name = "index_users_keycloak_id", columnList = "keycloak_id", unique = true)
        }
)
public class User extends BaseEntity {

    @Column(name = "email", nullable = false, unique = true, length = 255)
    private String email;

    /**
     * Claim "sub" của Keycloak – khóa liên kết bền vững giữa tài khoản SSO và dữ liệu nghiệp vụ cục bộ
     * (email có thể đổi, sub thì không). Null với tài khoản seed chưa từng đăng nhập qua Keycloak.
     */
    @Column(name = "keycloak_id", unique = true, length = 36)
    private String keycloakId;

    /**
     * Không còn dùng từ Phase 3: mật khẩu do Keycloak quản lý. Giữ cột để tương thích dữ liệu cũ.
     */
    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(name = "phone_number", unique = true, length = 20)
    private String phoneNumber;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 20)
    private UserRole role;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private UserStatus status = UserStatus.PENDING_VERIFICATION;

    @Builder.Default
    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified = false;

    @Builder.Default
    @Column(name = "staff_operations_enabled", nullable = false)
    private boolean staffOperationsEnabled = true;

    @Column(name = "auth_revoked_at")
    private Instant authRevokedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    /**
     * Chỉ áp dụng cho role STAFF: chi nhánh khách sạn mà nhân viên đang làm việc.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_hotel_id")
    private Hotel assignedHotel;

    /**
     * Chỉ áp dụng cho role VENDOR: danh sách khách sạn (chi nhánh) thuộc sở hữu.
     */
    @Builder.Default
    @OneToMany(mappedBy = "owner", fetch = FetchType.LAZY)
    private List<Hotel> ownedHotels = new ArrayList<>();
}
