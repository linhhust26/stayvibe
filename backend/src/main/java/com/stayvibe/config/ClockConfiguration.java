package com.stayvibe.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/**
 * Đồng hồ dùng chung theo múi giờ Việt Nam; inject Clock thay vì gọi LocalDate.now() để test được logic theo ngày.
 */
@Configuration
public class ClockConfiguration {

    public static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Bean
    public Clock clock() {
        return Clock.system(BUSINESS_ZONE);
    }
}
