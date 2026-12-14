package com.stayvibe.booking.service;

import com.stayvibe.booking.entity.Booking;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.security.HotelAccessPolicy;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Ai được xem/hủy một đơn đặt phòng:
 * <ul>
 *   <li>Chủ đơn (CUSTOMER) – khớp Keycloak subject; đơn guest checkout cũ thì khớp email ĐÃ XÁC MINH.</li>
 *   <li>Nhân sự vận hành khách sạn của đơn (STAFF/VENDOR/ADMIN – xem {@link HotelAccessPolicy}).</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class BookingAccessPolicy {

    private final HotelAccessPolicy hotelAccessPolicy;

    public boolean isOwner(Authentication authentication, Booking booking) {
        AuthenticatedUser caller = AuthenticatedUser.from(authentication);
        User customer = booking.getCustomer();
        if (customer != null) {
            return caller.subject().equals(customer.getKeycloakId());
        }
        return caller.emailVerified() && caller.email() != null && caller.email().equalsIgnoreCase(booking.getGuestEmail());
    }

    public boolean canOperate(Authentication authentication, Booking booking) {
        AuthenticatedUser caller = AuthenticatedUser.from(authentication);
        boolean isBackOffice = caller.hasRole(UserRole.STAFF) || caller.hasRole(UserRole.VENDOR) || caller.hasRole(UserRole.ADMIN);
        return isBackOffice && hotelAccessPolicy.canOperate(authentication, booking.getHotel().getId());
    }

    public boolean canView(Authentication authentication, Booking booking) {
        return isOwner(authentication, booking) || canOperate(authentication, booking);
    }
}
