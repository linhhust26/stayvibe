package com.stayvibe.notification;

import com.stayvibe.booking.entity.BookingStatus;
import com.stayvibe.booking.event.BookingEvent;
import com.stayvibe.config.ClockConfiguration;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import static org.springframework.web.util.HtmlUtils.htmlEscape;

/**
 * Soạn và gửi email xác nhận đặt phòng (HTML + ảnh QR nhúng inline qua Content-ID).
 */
@Slf4j
@Component
public class BookingConfirmationMailer {

    private static final String QR_CONTENT_ID = "booking-qr";
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("EEEE, dd/MM/yyyy", Locale.of("vi", "VN"));
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")
            .withZone(ClockConfiguration.BUSINESS_ZONE);

    private final JavaMailSender mailSender;
    private final QrCodeGenerator qrCodeGenerator;
    private final String fromAddress;
    private final String frontendBaseUrl;

    public BookingConfirmationMailer(
            JavaMailSender mailSender,
            QrCodeGenerator qrCodeGenerator,
            @Value("${application.mail.from}") String fromAddress,
            @Value("${application.frontend-base-url}") String frontendBaseUrl
    ) {
        this.mailSender = mailSender;
        this.qrCodeGenerator = qrCodeGenerator;
        this.fromAddress = fromAddress;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/$", "");
    }

    public void sendBookingConfirmation(BookingEvent event) {
        boolean isPendingPayment = event.status() == BookingStatus.PENDING_PAYMENT;
        String subject = isPendingPayment
                ? "[StayVibe] Giữ chỗ thành công %s – vui lòng thanh toán trước %s"
                        .formatted(event.bookingCode(), TIME_FORMAT.format(event.holdExpiresAt()))
                : "[StayVibe] Xác nhận đặt phòng %s – %s".formatted(event.bookingCode(), event.hotelName());
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(event.guestEmail());
            helper.setSubject(subject);
            helper.setText(buildHtml(event, isPendingPayment), true);
            // QR chứa mã đặt phòng – quầy lễ tân quét để tra cứu.
            helper.addInline(QR_CONTENT_ID, new ByteArrayResource(qrCodeGenerator.generatePng(event.bookingCode(), 280)), "image/png");
            mailSender.send(mimeMessage);
            log.info("Đã gửi email xác nhận đơn {} tới {}", event.bookingCode(), event.guestEmail());
        } catch (MessagingException exception) {
            // Ném lại để listener retry rồi chuyển sang dead-letter queue nếu vẫn lỗi.
            throw new MailSendException("Không soạn được email cho đơn " + event.bookingCode(), exception);
        }
    }

    private String buildHtml(BookingEvent event, boolean isPendingPayment) {
        String bookingUrl = frontendBaseUrl + "/bookings/" + event.bookingCode();
        String paymentBlock = isPendingPayment
                ? """
                  <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:16px;margin:20px 0">
                    <strong>Đơn đang được giữ chỗ đến %s.</strong><br>
                    Vui lòng chuyển khoản <strong>%s</strong> – nội dung <code>%s</code>.
                    Quá thời hạn trên, hệ thống sẽ tự động hủy giữ chỗ và mở lại phòng.
                  </div>
                  """.formatted(TIME_FORMAT.format(event.holdExpiresAt()), formatMoney(event.totalAmount(), event.currency()),
                        htmlEscape(event.bookingCode()))
                : "";
        return """
                <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;color:#18181b">
                  <h2 style="color:#0f766e;margin-bottom:4px">%s</h2>
                  <p>Xin chào %s, cảm ơn bạn đã đặt phòng tại <strong>%s</strong>.</p>
                  %s
                  <div style="text-align:center;margin:24px 0">
                    <img src="cid:%s" alt="QR %s" width="200" height="200"><br>
                    <span style="font-family:monospace;font-size:24px;letter-spacing:4px;font-weight:bold">%s</span><br>
                    <small style="color:#71717a">Xuất trình mã QR này tại quầy lễ tân khi nhận phòng</small>
                  </div>
                  <table style="width:100%%;border-collapse:collapse;font-size:14px">
                    <tr><td style="padding:6px 0;color:#71717a">Phòng</td><td>%d × %s</td></tr>
                    <tr><td style="padding:6px 0;color:#71717a">Nhận phòng</td><td>%s</td></tr>
                    <tr><td style="padding:6px 0;color:#71717a">Trả phòng</td><td>%s</td></tr>
                    <tr><td style="padding:6px 0;color:#71717a">Số đêm</td><td>%d</td></tr>
                    <tr><td style="padding:6px 0;color:#71717a">Khách</td><td>%d người lớn, %d trẻ em</td></tr>
                    <tr><td style="padding:6px 0;color:#71717a">Tổng cộng</td><td><strong>%s</strong></td></tr>
                  </table>
                  <p style="margin-top:24px"><a href="%s" style="background:#0f766e;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Xem đơn đặt phòng</a></p>
                  <p style="color:#a1a1aa;font-size:12px">Email tự động từ StayVibe – vui lòng không trả lời.</p>
                </div>
                """.formatted(
                isPendingPayment ? "Giữ chỗ thành công" : "Đặt phòng thành công",
                htmlEscape(event.guestFullName()),
                htmlEscape(event.hotelName()),
                paymentBlock,
                QR_CONTENT_ID,
                htmlEscape(event.bookingCode()),
                htmlEscape(event.bookingCode()),
                event.numberOfRooms(),
                htmlEscape(event.roomTypeName()),
                DATE_FORMAT.format(event.checkInDate()),
                DATE_FORMAT.format(event.checkOutDate()),
                event.numberOfNights(),
                event.adults(),
                event.children(),
                formatMoney(event.totalAmount(), event.currency()),
                htmlEscape(bookingUrl));
    }

    private static String formatMoney(BigDecimal amount, String currency) {
        NumberFormat numberFormat = NumberFormat.getNumberInstance(Locale.of("vi", "VN"));
        numberFormat.setMaximumFractionDigits(0);
        return numberFormat.format(amount) + ("VND".equals(currency) ? " ₫" : " " + currency);
    }
}
