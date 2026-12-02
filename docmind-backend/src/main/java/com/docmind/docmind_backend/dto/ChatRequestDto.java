package com.docmind.docmind_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ChatRequestDto {


    private String question;
    private String conversationId;
    private UUID documentId;
    private Integer topK;
    private Double minSimilarity;
}
