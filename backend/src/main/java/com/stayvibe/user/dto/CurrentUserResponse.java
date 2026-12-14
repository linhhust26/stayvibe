package com.stayvibe.user.dto;

import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.user.entity.UserRole;

import java.util.List;
import java.util.Set;

/**
 * Hồ sơ người dùng hiện tại: danh tính từ Keycloak + dữ liệu nghiệp vụ cục bộ (chi nhánh được vận hành).
 */
public record CurrentUserResponse(
        Long id,
        String keycloakId,
        String email,
        String fullName,
        Set<UserRole> roles,
        List<OperableHotel> operableHotels
) {

    public record OperableHotel(Long id, String name, String slug, String city) {

        public static OperableHotel fromEntity(Hotel hotel) {
            return new OperableHotel(hotel.getId(), hotel.getName(), hotel.getSlug(), hotel.getCity());
        }
    }
}
