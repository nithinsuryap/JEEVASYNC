package com.jeevasync.search.dto;

import java.util.List;

public record SearchGroup(
        String category,
        List<SearchResultItem> results) {
}
