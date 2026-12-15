package com.stayvibe.management;

import com.stayvibe.booking.repository.BookingRoomRepository;
import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.hotel.entity.*;
import com.stayvibe.hotel.repository.*;
import com.stayvibe.security.AuthenticatedUser;
import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.entity.UserStatus;
import com.stayvibe.user.repository.UserRepository;
import com.stayvibe.user.service.UserProvisioningService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import static com.stayvibe.management.PropertyManagementModels.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VendorPropertyService {
    private final HotelRepository hotels;
    private final RoomTypeRepository roomTypes;
    private final RoomRepository rooms;
    private final AmenityRepository amenities;
    private final UserRepository users;
    private final BookingRoomRepository allocations;
    private final UserProvisioningService provisioning;
    private final PortfolioMetricsService metrics;
    private final Clock clock;

    public PortfolioMetricsService.PortfolioMetrics dashboard(Authentication authentication) {
        return metrics.forVendor(vendorId(authentication));
    }

    public List<HotelView> list(Authentication authentication) {
        return hotels.findAllByOwnerIdOrderByNameAsc(vendorId(authentication)).stream().map(HotelView::from).toList();
    }

    public HotelView detail(long hotelId, Authentication authentication) {
        return HotelView.from(findOwnedHotel(hotelId, vendorId(authentication), false));
    }

    @Transactional
    public HotelView create(HotelInput form, Authentication authentication) {
        User owner = provisioning.ensureLinked(AuthenticatedUser.from(authentication));
        Hotel hotel = Hotel.builder().owner(owner).slug(newSlug(form.name())).build();
        applyHotelFields(hotel, form);
        return HotelView.from(hotels.save(hotel));
    }

    @Transactional
    public HotelView edit(long hotelId, HotelInput form, Authentication authentication) {
        Hotel hotel = findOwnedHotel(hotelId, vendorId(authentication), true);
        if (hotel.getStatus() == HotelStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException("HOTEL_UNDER_REVIEW", "Hồ sơ đang được kiểm duyệt");
        }
        applyHotelFields(hotel, form);
        return HotelView.from(hotel);
    }

    @Transactional
    public HotelView submit(long hotelId, Authentication authentication) {
        Hotel hotel = findOwnedHotel(hotelId, vendorId(authentication), true);
        if (hotel.getStatus() != HotelStatus.DRAFT && hotel.getStatus() != HotelStatus.REJECTED) {
            throw new BusinessRuleException("HOTEL_CANNOT_SUBMIT", "Chỉ có thể gửi duyệt hồ sơ nháp hoặc hồ sơ bị từ chối");
        }
        if (hotel.getRoomTypes().stream().noneMatch(RoomType::isActive)) {
            throw new BusinessRuleException("ROOM_TYPE_REQUIRED", "Cần ít nhất một loại phòng đang mở bán");
        }
        hotel.setStatus(HotelStatus.PENDING_APPROVAL);
        hotel.setModerationReason(null);
        return HotelView.from(hotel);
    }

    public Inventory inventory(long hotelId, Authentication authentication) {
        findOwnedHotel(hotelId, vendorId(authentication), false);
        return new Inventory(roomTypes.findAllByHotelIdOrderByNameAsc(hotelId).stream().map(RoomTypeView::from).toList(),
                rooms.findAllByHotelIdOrderByRoomNumberAsc(hotelId).stream().map(RoomView::from).toList());
    }

    @Transactional
    public RoomTypeView saveRoomType(long hotelId, Long typeId, RoomTypeInput form, Authentication authentication) {
        long owner = vendorId(authentication);
        RoomType type = typeId == null ? new RoomType() : lockedType(hotelId, typeId, owner);
        Hotel hotel = findOwnedHotel(hotelId, owner, true);
        type.setName(form.name().strip());
        type.setDescription(form.description());
        type.setBasePrice(form.basePrice());
        type.setMaxAdults(form.maxAdults());
        type.setMaxChildren(form.maxChildren());
        type.setBedType(form.bedType());
        type.setBedCount(form.bedCount());
        type.getImageUrls().clear();
        type.getImageUrls().addAll(form.imageUrls().stream().distinct().toList());
        type.setAmenities(resolveAmenities(form.amenityCodes()));
        type.setActive(form.active());
        if (typeId == null) hotel.addRoomType(type);
        else hotel.recalculateLowestNightlyPrice();
        return RoomTypeView.from(roomTypes.save(type));
    }

    @Transactional
    public RoomView saveRoom(long hotelId, long typeId, Long roomId, RoomInput form, Authentication authentication) {
        RoomType type = lockedType(hotelId, typeId, vendorId(authentication));
        Room room = roomId == null ? Room.builder().hotel(type.getHotel()).roomType(type).build()
                : rooms.findById(roomId)
                        .filter(found -> found.getRoomType().getId().equals(typeId))
                        .orElseThrow(() -> new ResourceNotFoundException("phòng", "id", roomId));
        if (roomId != null && (form.status() == RoomStatus.OUT_OF_SERVICE || form.status() == RoomStatus.MAINTENANCE)
                && room.getStatus() != form.status()
                && allocations.existsByRoomIdAndActiveTrueAndCheckOutDateGreaterThan(roomId, LocalDate.now(clock))) {
            throw new BusinessRuleException("ROOM_HAS_ACTIVE_BOOKINGS", "Phòng đang có đơn lưu trú hoặc giữ chỗ");
        }
        room.setRoomNumber(form.roomNumber().strip());
        room.setFloorNumber(form.floorNumber());
        room.setStatus(form.status());
        room.setNotes(form.notes());
        return RoomView.from(rooms.save(room));
    }

    public List<UserView> staff(Authentication authentication) {
        return users.findByRoleAndAssignedHotelOwnerIdOrderByFullNameAsc(UserRole.STAFF, vendorId(authentication))
                .stream().map(UserView::from).toList();
    }

    @Transactional
    public UserView moveStaff(long userId, long hotelId, Authentication authentication) {
        long owner = vendorId(authentication);
        Hotel destination = findOwnedHotel(hotelId, owner, false);
        User employee = managedStaff(userId, owner);
        employee.setAssignedHotel(destination);
        return UserView.from(employee);
    }

    @Transactional
    public UserView setStaffStatus(long userId, boolean enabled, Authentication authentication) {
        User employee = managedStaff(userId, vendorId(authentication));
        employee.setStaffOperationsEnabled(enabled);
        return UserView.from(employee);
    }

    private User managedStaff(long id, long owner) {
        return users.findByIdForUpdate(id)
                .filter(user -> user.getRole() == UserRole.STAFF && user.getAssignedHotel() != null
                        && user.getStatus() != UserStatus.DELETED
                        && user.getAssignedHotel().getOwner().getId().equals(owner))
                .orElseThrow(() -> new ResourceNotFoundException("nhân viên", "id", id));
    }

    private long vendorId(Authentication authentication) {
        return provisioning.findLinkedUser(AuthenticatedUser.from(authentication)).map(User::getId)
                .orElseThrow(() -> new BusinessRuleException("VENDOR_PROFILE_REQUIRED", "Vui lòng đồng bộ hồ sơ tài khoản trước"));
    }

    private Hotel findOwnedHotel(long hotelId, long owner, boolean lock) {
        return (lock ? hotels.findByIdForUpdate(hotelId) : hotels.findById(hotelId))
                .filter(hotel -> hotel.getOwner().getId().equals(owner))
                .orElseThrow(() -> new ResourceNotFoundException("khách sạn", "id", hotelId));
    }

    private RoomType lockedType(long hotelId, long typeId, long owner) {
        return roomTypes.findByIdForUpdate(typeId)
                .filter(type -> type.getHotel().getId().equals(hotelId) && type.getHotel().getOwner().getId().equals(owner))
                .orElseThrow(() -> new ResourceNotFoundException("loại phòng", "id", typeId));
    }

    private Set<Amenity> resolveAmenities(List<String> codes) {
        Set<String> unique = new HashSet<>(codes);
        Set<Amenity> selected = new HashSet<>(amenities.findAllByCodeIn(unique));
        if (unique.size() != selected.size()) {
            throw new BusinessRuleException("UNKNOWN_AMENITY", "Có tiện ích không tồn tại");
        }
        return selected;
    }

    private void applyHotelFields(Hotel hotel, HotelInput form) {
        hotel.setName(form.name().strip());
        hotel.setDescription(form.description());
        hotel.setPropertyType(form.propertyType());
        hotel.setStarRating(form.starRating());
        hotel.setAddressLine(form.addressLine().strip());
        hotel.setDistrict(form.district());
        hotel.setCity(form.city().strip());
        hotel.setContactPhone(form.contactPhone());
        hotel.setContactEmail(form.contactEmail());
        hotel.getImageUrls().clear();
        hotel.getImageUrls().addAll(form.imageUrls().stream().distinct().toList());
        hotel.setThumbnailUrl(hotel.getImageUrls().isEmpty() ? null : hotel.getImageUrls().getFirst());
        hotel.setAmenities(resolveAmenities(form.amenityCodes()));
    }

    private static String newSlug(String name) {
        String slug = Normalizer.normalize(name.toLowerCase(Locale.ROOT).replace('đ', 'd'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return (slug.isBlank() ? "hotel" : slug.substring(0, Math.min(slug.length(), 180))) + "-" + UUID.randomUUID();
    }

    public record Inventory(List<RoomTypeView> roomTypes, List<RoomView> rooms) {}
}
