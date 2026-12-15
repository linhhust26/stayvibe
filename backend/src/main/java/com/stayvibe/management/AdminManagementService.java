package com.stayvibe.management;

import com.stayvibe.common.dto.PageResponse;
import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.entity.UserStatus;
import com.stayvibe.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Clock;
import java.util.List;
import java.util.Locale;
import static com.stayvibe.management.PropertyManagementModels.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminManagementService {
    private final HotelRepository hotels;
    private final UserRepository users;
    private final KeycloakManagementClient keycloak;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public PageResponse<HotelView> hotels(HotelStatus status, int page) {
        return PageResponse.from(hotels.findForModeration(status, pageBy("updatedAt", page)), HotelView::from);
    }

    public HotelView hotel(long id) {
        return HotelView.from(hotels.findById(id).orElseThrow(() -> missingHotel(id)));
    }

    public List<Branch> branches() {
        return hotels.findAll(Sort.by("name")).stream().map(h -> new Branch(h.getId(), h.getName())).toList();
    }

    @Transactional
    public HotelView moderate(long id, ModerationInput form) {
        Hotel hotel = hotels.findByIdForUpdate(id).orElseThrow(() -> missingHotel(id));
        HotelStatus target = form.status();
        HotelStatus current = hotel.getStatus();
        boolean allowed = switch (target) {
            case ACTIVE -> current == HotelStatus.PENDING_APPROVAL || current == HotelStatus.SUSPENDED;
            case REJECTED -> current == HotelStatus.PENDING_APPROVAL;
            case SUSPENDED -> current == HotelStatus.ACTIVE;
            default -> false;
        };
        if (!allowed) throw new BusinessRuleException("INVALID_MODERATION", "Không thể chuyển trạng thái hồ sơ");
        if (target == HotelStatus.REJECTED && (form.reason() == null || form.reason().isBlank())) {
            throw new BusinessRuleException("REJECTION_REASON_REQUIRED", "Cần nhập lý do từ chối");
        }
        hotel.setStatus(target);
        hotel.setModerationReason(target == HotelStatus.ACTIVE || form.reason() == null ? null : form.reason().strip());
        return HotelView.from(hotel);
    }

    public PageResponse<UserView> users(UserRole role, String query, int page) {
        return PageResponse.from(users.searchUsers(role, query == null ? "" : query.strip().toLowerCase(Locale.ROOT),
                pageBy("createdAt", page)), UserView::from);
    }

    public UserView user(long id) {
        return users.findById(id).map(UserView::from)
                .orElseThrow(() -> new ResourceNotFoundException("tài khoản", "id", id));
    }

    @Transactional
    public UserView assign(long id, Long hotelId) {
        User user = lockUser(id);
        if (user.getRole() != UserRole.STAFF || user.getStatus() == UserStatus.DELETED) {
            throw new BusinessRuleException("NOT_A_STAFF_ACCOUNT", "Chỉ có thể phân công nhân viên");
        }
        user.setAssignedHotel(hotelId == null ? null : hotels.findById(hotelId).orElseThrow(() -> missingHotel(hotelId)));
        return UserView.from(user);
    }

    @Transactional
    public UserView setEnabled(long id, boolean enabled, Authentication authentication) {
        lockIdentityAdministration();
        User user = lockUser(id);
        String subject = requireLinked(user);
        if (!enabled) rejectSelfChange(authentication, subject);
        String token = keycloak.token();
        if (!enabled && (user.getRole() == UserRole.ADMIN || hasAdminRole(token, subject))) requireOtherAdmin(token, subject);
        keycloak.setEnabled(token, subject, enabled);
        user.setStatus(enabled ? UserStatus.ACTIVE : UserStatus.SUSPENDED);
        user.setAuthRevokedAt(clock.instant());
        return UserView.from(user);
    }

    @Transactional
    public UserView setRole(long id, UserRole role, Authentication authentication) {
        lockIdentityAdministration();
        User user = lockUser(id);
        String subject = requireLinked(user);
        rejectSelfChange(authentication, subject);
        if (role != UserRole.VENDOR && !hotels.findAllByOwnerIdOrderByNameAsc(id).isEmpty()) {
            throw new BusinessRuleException("ACCOUNT_OWNS_HOTELS", "Tài khoản vẫn đang sở hữu khách sạn");
        }
        String token = keycloak.token();
        var directRoles = keycloak.roles(token, subject, false);
        if (role != UserRole.ADMIN && (user.getRole() == UserRole.ADMIN || hasAdminRole(token, subject))) {
            if (directRoles.stream().noneMatch(mapping -> mapping.name().equals("ADMIN"))) {
                throw new BusinessRuleException("INHERITED_ADMIN_ROLE", "Quyền ADMIN kế thừa phải được quản lý ở Keycloak");
            }
            requireOtherAdmin(token, subject);
        }
        keycloak.setBusinessRole(token, subject, role, directRoles);
        user.setRole(role);
        user.setAuthRevokedAt(clock.instant());
        if (role != UserRole.STAFF) user.setAssignedHotel(null);
        return UserView.from(user);
    }

    private boolean hasAdminRole(String token, String subject) {
        return keycloak.roles(token, subject, true).stream().anyMatch(role -> role.name().equals("ADMIN"));
    }

    private void requireOtherAdmin(String token, String subject) {
        for (int offset = 0; ; offset += 50) {
            var accounts = keycloak.listAdmins(token, offset);
            if (accounts.stream().anyMatch(account -> Boolean.TRUE.equals(account.enabled()) && !subject.equals(account.id())
                    && users.findByKeycloakId(account.id())
                            .map(user -> user.getStatus() != UserStatus.SUSPENDED && user.getStatus() != UserStatus.DELETED)
                            .orElse(true))) {
                return;
            }
            if (accounts.size() < 50) break;
        }
        throw new BusinessRuleException("LAST_ADMIN", "Cần giữ ít nhất một tài khoản quản trị đang hoạt động");
    }

    private static void rejectSelfChange(Authentication authentication, String subject) {
        if (AuthenticatedUser.from(authentication).subject().equals(subject)) {
            throw new BusinessRuleException("SELF_ADMIN_CHANGE", "Không thể thay đổi quyền hoặc vô hiệu hóa tài khoản đang dùng");
        }
    }

    private static String requireLinked(User user) {
        if (user.getKeycloakId() == null || user.getStatus() == UserStatus.DELETED) {
            throw new BusinessRuleException("IDENTITY_NOT_LINKED", "Tài khoản chưa liên kết với danh tính Keycloak còn hoạt động");
        }
        return user.getKeycloakId();
    }

    private void lockIdentityAdministration() {
        jdbc.queryForObject("SELECT name FROM operations_locks WHERE name = 'identity-admin' FOR UPDATE", String.class);
    }

    private User lockUser(long id) {
        return users.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("tài khoản", "id", id));
    }

    private static ResourceNotFoundException missingHotel(long id) {
        return new ResourceNotFoundException("khách sạn", "id", id);
    }

    private static PageRequest pageBy(String sort, int page) {
        return PageRequest.of(Math.max(0, page), 15, Sort.by(Sort.Direction.DESC, sort, "id"));
    }

    public record Branch(Long id, String name) {}
}
