package com.stayvibe.security;

import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.service.UserProvisioningService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * Phân quyền theo dữ liệu (multi-tenant theo chi nhánh) – phần RBAC thuần không diễn đạt được:
 * <ul>
 *   <li>ADMIN: mọi khách sạn.</li>
 *   <li>VENDOR: các khách sạn mình sở hữu (hotels.owner_id).</li>
 *   <li>STAFF: đúng chi nhánh được phân công (users.assigned_hotel_id).</li>
 * </ul>
 * Dùng trong SpEL: {@code @PreAuthorize("@hotelAccessPolicy.canOperate(authentication, #hotelId)")}
 * và trong interceptor STOMP khi lễ tân subscribe kênh thông báo.
 */
@Component("hotelAccessPolicy")
@RequiredArgsConstructor
public class HotelAccessPolicy {

    private final UserProvisioningService userProvisioningService;
    private final HotelRepository hotelRepository;

    @Transactional(readOnly = true)
    public boolean canOperate(Authentication authentication, Long hotelId) {
        if (authentication == null || hotelId == null || !authentication.isAuthenticated()) {
            return false;
        }
        AuthenticatedUser caller = AuthenticatedUser.from(authentication);
        if (caller.hasRole(UserRole.ADMIN)) {
            return true;
        }
        Optional<User> localUser = userProvisioningService.findLinkedUser(caller);
        if (localUser.isEmpty()) {
            return false;
        }
        User user = localUser.get();
        if (caller.hasRole(UserRole.STAFF) && user.isStaffOperationsEnabled() && user.getAssignedHotel() != null
                && hotelId.equals(user.getAssignedHotel().getId())) {
            return true;
        }
        return caller.hasRole(UserRole.VENDOR) && hotelRepository.existsByIdAndOwnerId(hotelId, user.getId());
    }
}
