package com.jeevasync.search.dto;

public record SearchResultItem(
        String type,
        Long id,
        String title,
        String description) {
}
