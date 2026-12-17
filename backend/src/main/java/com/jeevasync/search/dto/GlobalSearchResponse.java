package com.jeevasync.search.dto;

import java.util.List;

public record GlobalSearchResponse(
        String query,
        List<SearchGroup> groups) {
}
