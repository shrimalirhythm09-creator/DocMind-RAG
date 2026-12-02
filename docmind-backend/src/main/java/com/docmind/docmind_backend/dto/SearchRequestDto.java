package com.docmind.docmind_backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SearchRequestDto {
    @NotBlank(message = "Query cannot be empty")
    private String query;

    private UUID documentId;
    private Integer topk;
    private Double SimilarityScore;


}
