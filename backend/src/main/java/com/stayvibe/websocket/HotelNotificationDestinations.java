package com.stayvibe.websocket;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kênh STOMP theo từng chi nhánh: {@code /topic/hotels.{hotelId}.bookings}.
 */
public final class HotelNotificationDestinations {

    private static final Pattern HOTEL_BOOKINGS_TOPIC = Pattern.compile("^/topic/hotels\\.(\\d+)\\.bookings$");

    private HotelNotificationDestinations() {
    }

    public static String bookingsOf(Long hotelId) {
        return "/topic/hotels." + hotelId + ".bookings";
    }

    public static Optional<Long> parseHotelId(String destination) {
        if (destination == null) {
            return Optional.empty();
        }
        Matcher matcher = HOTEL_BOOKINGS_TOPIC.matcher(destination);
        return matcher.matches() ? Optional.of(Long.valueOf(matcher.group(1))) : Optional.empty();
    }
}
