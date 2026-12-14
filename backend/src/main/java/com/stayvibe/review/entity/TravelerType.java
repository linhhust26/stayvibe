package com.stayvibe.review.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum TravelerType {
    SOLO("Du lịch một mình"),
    COUPLE("Cặp đôi"),
    FAMILY("Gia đình"),
    FRIENDS("Nhóm bạn"),
    BUSINESS("Công tác");

    private final String displayName;
}
