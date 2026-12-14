package com.stayvibe.review.repository;

public interface CategoryScoreProjection {

    Double getCleanliness();

    Double getLocation();

    Double getService();

    Double getValueForMoney();

    Long getReviewCount();
}
