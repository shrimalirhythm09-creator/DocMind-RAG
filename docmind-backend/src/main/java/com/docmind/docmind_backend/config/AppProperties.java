package com.docmind.docmind_backend.config;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data

@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private RagProperties rag = new RagProperties();
    private CorsProperties cors = new CorsProperties();


    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CorsProperties {
        private String allowedOrigins = "*";
        private String allowedMethods = "GET,POST,PUT,DELETE,OPTIONS";
        private String allowedHeaders = "*";
    }


    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RagProperties{

        private int  chunkSize = 600;
        private int minChunkSizeChars = 350;
        private int minChunkLengthToEmbed = 5;
        private int  maxNumChunk = 10000;
        private int topk = 5;
        private double similarityThreshold = 0.0;
    }



}
