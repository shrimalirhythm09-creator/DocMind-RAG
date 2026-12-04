package com.docmind.docmind_backend.controller;

import com.docmind.docmind_backend.dto.LoginRequest;
import com.docmind.docmind_backend.dto.LoginResponse;
import com.docmind.docmind_backend.dto.RegisterUserRequest;
import com.docmind.docmind_backend.dto.UserDto;
import com.docmind.docmind_backend.entity.User;
import com.docmind.docmind_backend.repositary.UserRepositary;
import com.docmind.docmind_backend.service.CustomUserDetail;
import com.docmind.docmind_backend.service.JwtService;
import com.docmind.docmind_backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepositary userRepositary;
    private final UserService userService;
    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest loginRequest
    ){
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                loginRequest.username(),
                loginRequest.password()
        );
     Authentication authenticated =   authenticationManager.authenticate(authentication);
     User user = userRepositary.findByUsername(loginRequest.username())
             .orElseThrow(() -> new RuntimeException("User not found"));

     String token = jwtService.genrateToken(new CustomUserDetail(user));

     var response =
             new LoginResponse(token,new UserDto(user.getId(),user.getUsername(),user.getEmail(),user.getRole()));

     return ResponseEntity.ok(response);

    }


    @PostMapping("/register")
    public ResponseEntity<UserDto> register(
            @RequestBody RegisterUserRequest registerUserRequest
    ){
        UserDto userDto = userService.registerUser(registerUserRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(userDto);
    }
}
