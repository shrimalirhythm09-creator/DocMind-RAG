package com.docmind.docmind_backend.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;


@Configuration
@RequiredArgsConstructor
public class CorsConfig implements WebMvcConfigurer {

    private final AppProperties appProperties;

    @Override
    public void addCorsMappings(CorsRegistry registry) {

        String [] allowedOrigins = appProperties.getCors().getAllowedOrigins().split(",");
        String [] allowedMeathods = appProperties.getCors().getAllowedMethods().split(",");
        String [] allowedHeaders = appProperties.getCors().getAllowedHeaders().split(",");


        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods(allowedMeathods)
                .allowedHeaders(allowedHeaders)
                .allowCredentials(true);
    }

}
