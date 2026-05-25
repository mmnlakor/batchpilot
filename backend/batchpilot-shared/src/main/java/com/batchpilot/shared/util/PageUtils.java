package com.batchpilot.shared.util;

import com.batchpilot.shared.dto.PageResponse;

import java.util.List;

public final class PageUtils {

    private PageUtils() {
    }

    public static <T> PageResponse<T> paginate(List<T> items, int page, int size) {
        int fromIndex = Math.min(page * size, items.size());
        int toIndex = Math.min(fromIndex + size, items.size());
        return new PageResponse<>(items.subList(fromIndex, toIndex), page, size, items.size());
    }
}
