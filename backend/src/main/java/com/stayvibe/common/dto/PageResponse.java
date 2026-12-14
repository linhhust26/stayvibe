package com.stayvibe.common.dto;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean hasNext
) {

    public static <SourceType, TargetType> PageResponse<TargetType> from(
            Page<SourceType> sourcePage,
            Function<SourceType, TargetType> mapper
    ) {
        return new PageResponse<>(
                sourcePage.getContent().stream().map(mapper).toList(),
                sourcePage.getNumber(),
                sourcePage.getSize(),
                sourcePage.getTotalElements(),
                sourcePage.getTotalPages(),
                sourcePage.hasNext()
        );
    }
}
