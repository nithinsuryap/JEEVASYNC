package com.jeevasync.search;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jeevasync.search.dto.GlobalSearchResponse;
import com.jeevasync.security.CurrentUser;

@RestController
@RequestMapping("/api/v1/search")
public class GlobalSearchController {

    private final GlobalSearchService searchService;

    public GlobalSearchController(GlobalSearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public GlobalSearchResponse search(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String q) {
        return searchService.search(CurrentUser.id(jwt), q);
    }
}
