package com.stayvibe.user.service;

import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserStatus;
import com.stayvibe.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Optional;

/**
 * Đồng bộ "just-in-time" tài khoản Keycloak vào bảng users.
 *
 * <p>Keycloak giữ danh tính và mật khẩu; database nghiệp vụ vẫn cần một dòng users để làm khóa ngoại
 * (bookings.customer_id, hotels.owner_id, users.assigned_hotel_id). Lần đầu một người dùng gọi API,
 * hệ thống liên kết theo {@code sub} (bền vững) hoặc theo email (khớp tài khoản seed có sẵn), nếu chưa có thì tạo mới.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserProvisioningService {

    private final UserRepository userRepository;
    private final Clock clock;

    @Transactional
    public User ensureLinked(AuthenticatedUser actor) {
        Optional<User> existing = findLinkedUser(actor);
        if (existing.isPresent()) {
            User user = existing.get();
            if (user.getStatus() == UserStatus.SUSPENDED || user.getStatus() == UserStatus.DELETED) {
                throw new AccessDeniedException("Tài khoản đã bị khóa trên hệ thống StayVibe");
            }
            if (actor.subject().equals(user.getKeycloakId()) && user.getRole() == actor.primaryRole()
                    && user.isEmailVerified() == actor.emailVerified()
                    && (!actor.emailVerified() || actor.email() == null || actor.email().equalsIgnoreCase(user.getEmail()))) {
                return user;
            }
        }
        return synchronize(actor);
    }

    @Transactional
    public User synchronize(AuthenticatedUser authenticatedUser) {
        User user = findLinkedUser(authenticatedUser).orElseGet(() -> createUser(authenticatedUser));

        if (user.getStatus() == UserStatus.SUSPENDED || user.getStatus() == UserStatus.DELETED) {
            throw new AccessDeniedException("Tài khoản đã bị khóa trên hệ thống StayVibe");
        }
        if (user.getKeycloakId() == null) {
            log.info("Liên kết tài khoản {} với Keycloak subject {}", user.getEmail(), authenticatedUser.subject());
            user.setKeycloakId(authenticatedUser.subject());
        }
        if (authenticatedUser.email() != null && authenticatedUser.emailVerified()) {
            user.setEmail(authenticatedUser.email());
        }
        user.setRole(authenticatedUser.primaryRole());
        user.setEmailVerified(authenticatedUser.emailVerified());
        user.setStatus(UserStatus.ACTIVE);
        user.setLastLoginAt(clock.instant());
        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public Optional<User> findLinkedUser(AuthenticatedUser authenticatedUser) {
        return userRepository.findByKeycloakId(authenticatedUser.subject())
                .or(() -> authenticatedUser.email() == null || !authenticatedUser.emailVerified()
                        ? Optional.empty()
                        : userRepository.findByEmailIgnoreCase(authenticatedUser.email())
                                // Không chiếm tài khoản đã liên kết với một subject Keycloak khác.
                                .filter(user -> user.getKeycloakId() == null
                                        || user.getKeycloakId().equals(authenticatedUser.subject())));
    }

    private User createUser(AuthenticatedUser authenticatedUser) {
        if (authenticatedUser.email() == null) {
            throw new BusinessRuleException("EMAIL_CLAIM_REQUIRED", "Tài khoản Keycloak thiếu địa chỉ email");
        }
        if (userRepository.existsByEmailIgnoreCase(authenticatedUser.email())) {
            throw new BusinessRuleException("EMAIL_ALREADY_LINKED", "Email đang được sử dụng hoặc cần xác minh trong Keycloak");
        }
        log.info("Tạo tài khoản mới từ Keycloak: {} ({})", authenticatedUser.email(), authenticatedUser.primaryRole());
        String fullName = authenticatedUser.fullName() == null || authenticatedUser.fullName().isBlank()
                ? authenticatedUser.email()
                : authenticatedUser.fullName().trim();
        return User.builder()
                .keycloakId(authenticatedUser.subject())
                .email(authenticatedUser.email())
                .fullName(fullName.length() > 150 ? fullName.substring(0, 150) : fullName)
                .role(authenticatedUser.primaryRole())
                .build();
    }
}
