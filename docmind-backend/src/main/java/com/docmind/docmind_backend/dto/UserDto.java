package com.docmind.docmind_backend.dto;

import com.docmind.docmind_backend.entity.Role;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

public record UserDto(
       Long id,
       String username,
       String password,
       Role role
       ) {


}
