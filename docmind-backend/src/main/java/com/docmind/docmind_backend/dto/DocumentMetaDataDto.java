package com.docmind.docmind_backend.dto;

import com.docmind.docmind_backend.entity.DocumentStatus;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class DocumentMetaDataDto {

    private UUID id;
    private String fileName;

    private String contentType;
    private Long fileSize;
    private Integer totalPages;
    private Integer totalChunks;
    private DocumentStatus status;
    private String  errorMessage;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
