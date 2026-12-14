package com.stayvibe.booking.service;

import com.stayvibe.booking.dto.HotelAvailabilityResponse;
import com.stayvibe.booking.dto.PriceBreakdownResponse;
import com.stayvibe.booking.dto.PriceQuoteResponse;
import com.stayvibe.booking.dto.RoomTypeAvailabilityResponse;
import com.stayvibe.common.exception.BusinessRuleException;
import com.stayvibe.common.exception.ResourceNotFoundException;
import com.stayvibe.hotel.entity.Hotel;
import com.stayvibe.hotel.entity.HotelStatus;
import com.stayvibe.hotel.entity.RoomType;
import com.stayvibe.hotel.repository.HotelRepository;
import com.stayvibe.hotel.repository.RoomCountProjection;
import com.stayvibe.hotel.repository.RoomRepository;
import com.stayvibe.hotel.repository.RoomTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Tra cứu kho phòng trống. Chỉ đọc và không khóa: kết quả là ảnh chụp tại thời điểm truy vấn,
 * việc giữ phòng thực sự được BookingService đảm bảo trong giao dịch có khóa.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AvailabilityService {

    private final HotelRepository hotelRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;
    private final PricingCalculator pricingCalculator;
    private final Clock clock;

    public HotelAvailabilityResponse getHotelAvailability(
            Long hotelId,
            LocalDate checkInDate,
            LocalDate checkOutDate,
            int adults,
            int children
    ) {
        StayPeriod stayPeriod = StayPeriod.of(checkInDate, checkOutDate, clock);
        Hotel hotel = hotelRepository.findById(hotelId)
                .filter(foundHotel -> foundHotel.getStatus() == HotelStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("khách sạn", "id", hotelId));

        Map<Long, Long> availableRoomCounts = toCountMap(
                roomRepository.countAvailableRoomsByRoomType(hotel.getId(), stayPeriod.checkInDate(), stayPeriod.checkOutDate()));
        Map<Long, Long> sellableRoomCounts = toCountMap(roomRepository.countSellableRoomsByRoomType(hotel.getId()));
        int totalGuests = adults + children;

        List<RoomTypeAvailabilityResponse> roomTypeAvailabilities = roomTypeRepository
                .findAllByHotelIdAndActiveTrueOrderByBasePriceAsc(hotel.getId())
                .stream()
                .map(roomType -> new RoomTypeAvailabilityResponse(
                        roomType.getId(),
                        roomType.getName(),
                        roomType.getDescription(),
                        roomType.getBedType(),
                        roomType.getBedCount(),
                        roomType.getAreaSquareMeters(),
                        roomType.getMaxAdults(),
                        roomType.getMaxChildren(),
                        List.copyOf(roomType.getImageUrls()),
                        availableRoomCounts.getOrDefault(roomType.getId(), 0L).intValue(),
                        sellableRoomCounts.getOrDefault(roomType.getId(), 0L).intValue(),
                        minimumRoomsForGuests(roomType, totalGuests),
                        PriceBreakdownResponse.from(
                                pricingCalculator.calculate(roomType.getBasePrice(), stayPeriod.numberOfNights(), 1))
                ))
                .toList();

        return new HotelAvailabilityResponse(
                hotel.getId(),
                stayPeriod.checkInDate(),
                stayPeriod.checkOutDate(),
                stayPeriod.numberOfNights(),
                adults,
                children,
                roomTypeAvailabilities
        );
    }

    public PriceQuoteResponse getPriceQuote(Long roomTypeId, LocalDate checkInDate, LocalDate checkOutDate, int numberOfRooms) {
        if (numberOfRooms < 1 || numberOfRooms > 5) {
            throw new BusinessRuleException("INVALID_ROOM_COUNT", "Số phòng phải từ 1 đến 5");
        }
        StayPeriod stayPeriod = StayPeriod.of(checkInDate, checkOutDate, clock);
        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .filter(RoomType::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("loại phòng", "id", roomTypeId));

        int availableRooms = roomRepository.findAvailableRooms(
                roomType.getId(), stayPeriod.checkInDate(), stayPeriod.checkOutDate(), Limit.unlimited()).size();

        return new PriceQuoteResponse(
                roomType.getHotel().getId(),
                roomType.getId(),
                roomType.getName(),
                stayPeriod.checkInDate(),
                stayPeriod.checkOutDate(),
                availableRooms,
                PriceBreakdownResponse.from(
                        pricingCalculator.calculate(roomType.getBasePrice(), stayPeriod.numberOfNights(), numberOfRooms))
        );
    }

    static int minimumRoomsForGuests(RoomType roomType, int totalGuests) {
        int maxOccupancy = Math.max(roomType.getMaxOccupancy(), 1);
        return Math.max(1, (totalGuests + maxOccupancy - 1) / maxOccupancy);
    }

    private static Map<Long, Long> toCountMap(List<RoomCountProjection> projections) {
        return projections.stream()
                .collect(Collectors.toMap(RoomCountProjection::getRoomTypeId, RoomCountProjection::getRoomCount));
    }
}
