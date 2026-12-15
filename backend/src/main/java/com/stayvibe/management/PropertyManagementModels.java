package com.stayvibe.management;

import com.stayvibe.hotel.entity.*;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.entity.UserStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public final class PropertyManagementModels {
    private static final String IMAGE_URL = "https://images\\.unsplash\\.com/[^\\s]+";

    private PropertyManagementModels() {}

    public record HotelInput(@NotBlank @Size(max = 200) String name, @Size(max = 6000) String description,
            @NotNull PropertyType propertyType, @NotNull @Min(1) @Max(5) Integer starRating,
            @NotBlank @Size(max = 255) String addressLine, @Size(max = 100) String district,
            @NotBlank @Size(max = 100) String city, @Size(max = 20) String contactPhone,
            @Email @Size(max = 255) String contactEmail,
            @NotNull @Size(max = 20) List<@NotBlank @Size(max = 500) @Pattern(regexp = IMAGE_URL) String> imageUrls,
            @NotNull @Size(max = 80) List<@NotBlank @Size(max = 60) String> amenityCodes) {}

    public record RoomTypeInput(@NotBlank @Size(max = 150) String name, @Size(max = 5000) String description,
            @NotNull @DecimalMin("1") @Digits(integer = 10, fraction = 2) BigDecimal basePrice,
            @NotNull @Min(1) @Max(30) Integer maxAdults, @NotNull @Min(0) @Max(20) Integer maxChildren,
            @NotNull BedType bedType, @NotNull @Min(1) @Max(20) Integer bedCount,
            @NotNull @Size(max = 20) List<@NotBlank @Size(max = 500) @Pattern(regexp = IMAGE_URL) String> imageUrls,
            @NotNull @Size(max = 80) List<@NotBlank @Size(max = 60) String> amenityCodes, boolean active) {}

    public record RoomInput(@NotBlank @Size(max = 20) String roomNumber, @Min(-10) @Max(300) Integer floorNumber,
                            @NotNull RoomStatus status, @Size(max = 500) String notes) {}

    public record ModerationInput(@NotNull HotelStatus status, @Size(max = 500) String reason) {}

    public record HotelView(Long id, String slug, String name, String description, PropertyType propertyType,
            HotelStatus status, Integer starRating, String addressLine, String district, String city,
            String contactPhone, String contactEmail, List<String> imageUrls, List<String> amenityCodes,
            String moderationReason, String ownerName) {
        public static HotelView from(Hotel hotel) {
            return new HotelView(hotel.getId(), hotel.getSlug(), hotel.getName(), hotel.getDescription(),
                    hotel.getPropertyType(), hotel.getStatus(), hotel.getStarRating(), hotel.getAddressLine(), hotel.getDistrict(),
                    hotel.getCity(), hotel.getContactPhone(), hotel.getContactEmail(), List.copyOf(hotel.getImageUrls()),
                    hotel.getAmenities().stream().map(Amenity::getCode).sorted().toList(),
                    hotel.getModerationReason(), hotel.getOwner().getFullName());
        }
    }

    public record RoomTypeView(Long id, String name, String description, BigDecimal basePrice, Integer maxAdults,
            Integer maxChildren, BedType bedType, Integer bedCount, List<String> imageUrls, List<String> amenityCodes, boolean active) {
        public static RoomTypeView from(RoomType type) {
            return new RoomTypeView(type.getId(), type.getName(), type.getDescription(), type.getBasePrice(),
                    type.getMaxAdults(), type.getMaxChildren(), type.getBedType(), type.getBedCount(),
                    List.copyOf(type.getImageUrls()), type.getAmenities().stream().map(Amenity::getCode).sorted().toList(), type.isActive());
        }
    }

    public record RoomView(Long id, Long roomTypeId, String roomTypeName, String roomNumber,
                           Integer floorNumber, RoomStatus status, String notes) {
        public static RoomView from(Room room) {
            return new RoomView(room.getId(), room.getRoomType().getId(), room.getRoomType().getName(),
                    room.getRoomNumber(), room.getFloorNumber(), room.getStatus(), room.getNotes());
        }
    }

    public record UserView(Long id, String fullName, String email, UserRole role, UserStatus status,
                           Long assignedHotelId, String assignedHotelName, boolean linked, boolean staffOperationsEnabled) {
        public static UserView from(User user) {
            Hotel assigned = user.getAssignedHotel();
            return new UserView(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.getStatus(),
                    assigned == null ? null : assigned.getId(), assigned == null ? null : assigned.getName(),
                    user.getKeycloakId() != null, user.isStaffOperationsEnabled());
        }
    }
}
