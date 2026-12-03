package com.docmind.docmind_backend.service;

import com.docmind.docmind_backend.entity.User;
import com.docmind.docmind_backend.repositary.UserRepositary;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailService implements UserDetailsService {

    private final UserRepositary userRepositary;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {

        Optional<User> user = userRepositary.findByUsername(username);

       return new CustomUserDetail(user.orElseThrow(()
               ->new UsernameNotFoundException("Invalid username or password")));
    }
}
