package com.docmind.docmind_backend.dto;

public record LoginRequest(
        String username,
        String password
) {
}
