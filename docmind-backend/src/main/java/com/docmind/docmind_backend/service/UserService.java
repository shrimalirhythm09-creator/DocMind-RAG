package com.docmind.docmind_backend.service;

import com.docmind.docmind_backend.dto.RegisterUserRequest;
import com.docmind.docmind_backend.dto.UserDto;
import com.docmind.docmind_backend.entity.Role;
import com.docmind.docmind_backend.entity.User;
import com.docmind.docmind_backend.repositary.UserRepositary;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@RequiredArgsConstructor
@Service
public class UserService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepositary userRepositary;

    public UserDto registerUser(RegisterUserRequest registerUserRequest) {

        if (registerUserRequest.username().isBlank()){
            throw  new IllegalArgumentException("Username cannot be blank");
        }

        if (userRepositary.existsByUsername(registerUserRequest.username())){
            throw new IllegalArgumentException("Username already exists");
        }

        User user = new User();
        user.setUsername(registerUserRequest.username());
        user.setEmail(registerUserRequest.email());
        user.setPassword(passwordEncoder.encode(registerUserRequest.password()));
        user.setRole(Role.USER);

        User savedUser = userRepositary.save(user);

        return new UserDto(savedUser.getId(),savedUser.getUsername(),savedUser.getEmail(),savedUser.getRole());
    }
}
