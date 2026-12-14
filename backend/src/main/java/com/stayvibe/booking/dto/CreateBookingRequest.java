package com.stayvibe.booking.dto;

import com.stayvibe.booking.entity.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateBookingRequest(
        @NotBlank @Size(min = 16, max = 64) String idempotencyKey,

        @NotNull Long roomTypeId,

        @NotNull LocalDate checkInDate,

        @NotNull LocalDate checkOutDate,

        @NotNull @Min(1) @Max(5) Integer numberOfRooms,

        @NotNull @Min(1) @Max(30) Integer adults,

        @Min(0) @Max(20) Integer children,

        @NotNull @Valid GuestInformation guest,

        @Size(max = 1000) String specialRequests,

        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Giờ đến dự kiến phải có dạng HH:mm") String estimatedArrivalTime,

        @NotNull PaymentMethod paymentMethod,

        @Valid CardInformation card
) {

    public int childrenOrZero() {
        return children == null ? 0 : children;
    }

    @AssertTrue(message = "Vui lòng nhập thông tin thẻ khi thanh toán bằng thẻ")
    public boolean isCardProvidedWhenRequired() {
        return paymentMethod != PaymentMethod.CREDIT_CARD || card != null;
    }

    public record GuestInformation(
            @NotBlank @Size(max = 150) String fullName,

            @NotBlank @Email @Size(max = 255) String email,

            @NotBlank
            @Pattern(regexp = "^(0|\\+84)\\d{9,10}$", message = "Số điện thoại không hợp lệ")
            String phoneNumber
    ) {
    }

    /**
     * Chỉ nhận tên chủ thẻ và 4 số cuối – không bao giờ truyền số thẻ đầy đủ hay CVC tới backend.
     */
    public record CardInformation(
            @NotBlank @Size(max = 100) String cardholderName,

            @NotBlank @Pattern(regexp = "^\\d{4}$", message = "4 số cuối của thẻ không hợp lệ") String lastFourDigits
    ) {
    }
}
