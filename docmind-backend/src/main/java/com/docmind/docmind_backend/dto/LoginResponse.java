package com.docmind.docmind_backend.dto;

public record LoginResponse(
        String accessToken,
        UserDto user
) {
}
