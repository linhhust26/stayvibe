package com.stayvibe.user.controller;

import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.user.dto.CurrentUserResponse;
import com.stayvibe.user.dto.CurrentUserResponse.OperableHotel;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.service.UserProvisioningService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/v1/me")
@RequiredArgsConstructor
public class CurrentUserController {

    private final UserProvisioningService userProvisioningService;
    private final HotelRepository hotelRepository;

    /**
     * Frontend gọi ngay sau khi đăng nhập SSO: đồng bộ tài khoản và lấy danh sách chi nhánh được vận hành
     * (dùng để chọn kênh WebSocket thông báo đặt phòng).
     */
    @GetMapping
    @Transactional
    public CurrentUserResponse getCurrentUser(Authentication authentication) {
        AuthenticatedUser caller = AuthenticatedUser.from(authentication);
        User user = userProvisioningService.ensureLinked(caller);
        return new CurrentUserResponse(
                user.getId(),
                user.getKeycloakId(),
                user.getEmail(),
                user.getFullName(),
                caller.roles(),
                operableHotels(caller, user).stream().map(OperableHotel::fromEntity).toList());
    }

    private List<Hotel> operableHotels(AuthenticatedUser caller, User user) {
        if (caller.hasRole(UserRole.ADMIN)) {
            return hotelRepository.findAllByStatusOrderByNameAsc(HotelStatus.ACTIVE);
        }
        List<Hotel> hotels = new ArrayList<>();
        if (caller.hasRole(UserRole.STAFF) && user.isStaffOperationsEnabled() && user.getAssignedHotel() != null) {
            hotels.add(user.getAssignedHotel());
        }
        if (caller.hasRole(UserRole.VENDOR)) {
            hotelRepository.findAllByOwnerIdOrderByNameAsc(user.getId()).stream()
                    .filter(hotel -> !hotels.contains(hotel))
                    .forEach(hotels::add);
        }
        return hotels;
    }
}
