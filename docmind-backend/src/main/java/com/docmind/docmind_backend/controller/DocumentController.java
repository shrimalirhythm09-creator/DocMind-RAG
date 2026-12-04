package com.docmind.docmind_backend.controller;

import com.docmind.docmind_backend.dto.ApiResponse;
import com.docmind.docmind_backend.dto.DocumentMetaDataDto;
import com.docmind.docmind_backend.dto.DocumentResponseDto;
import com.docmind.docmind_backend.entity.DocumentMetaData;
import com.docmind.docmind_backend.entity.User;
import com.docmind.docmind_backend.service.DocumenMetaDataService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.models.annotations.OpenAPI30;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/documents")
public class DocumentController {

    private final DocumenMetaDataService documenMetaDataService;

    @PostMapping(value = "/upload",consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload and index a document(PDF,DOCX,TEXT,MD,CSV)",
            description = "This api is used to upload and index document files."
    )
    public ResponseEntity<ApiResponse<DocumentResponseDto>>uploadDocument(
            @RequestParam("file")MultipartFile file,
            Authentication authentication
            ){

        User user = (User) authentication.getPrincipal();
        
        DocumentResponseDto documentResponseDto = this.documenMetaDataService.uploadAndProcess(file,user);
        return ResponseEntity.status(HttpStatus.CREATED)
                        .body(ApiResponse.<DocumentResponseDto>builder()
                        .success(true)
                        .data(documentResponseDto)
                        .message("Document uploaded Successfully")
                        .timestamp(LocalDateTime.now())
                        .build());
    }


    @PostMapping(value = "/upload-multiple",consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload and index multiple document simultanesously",
            description = "This api is used to upload and index multiple documents."
    )
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>>uploadMultiple(
            @RequestParam("files")
            List<MultipartFile>files,
            Authentication authentication
    ){
        User user = (User) authentication.getPrincipal();

        List<DocumentResponseDto>responseDtos = documenMetaDataService.uploadMultipleDocuments(files,user);


        return ResponseEntity.status(HttpStatus.CREATED)
                .body(
                        ApiResponse.<List<DocumentResponseDto>>
                                builder()
                                .success(true)
                                .message("Document uploaded Successfully")
                                .data(responseDtos)
                                .timestamp(LocalDateTime.now())
                                .build()
                );

    }


    @GetMapping("/{id}")
    @Operation(summary = "Get metadata of a specific document by ID")
    public ResponseEntity<ApiResponse<DocumentMetaDataDto>> getDocumentById(@PathVariable
                                                                            UUID id){
        DocumentMetaDataDto document = documenMetaDataService.getDocumentById(id);

        return ResponseEntity.ok(
                ApiResponse.<DocumentMetaDataDto>
                                builder()
                        .success(true)
                        .message("Single Document is here")
                        .data(document)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    @Operation(summary = "List all the uploaded Documents and their indexing status")
    public ResponseEntity<ApiResponse<List<DocumentMetaDataDto>>> getAllDocuments(){
      List<DocumentMetaDataDto> documents =  documenMetaDataService.getAllDocuments();

      return  ResponseEntity.ok(
                      ApiResponse.<List<DocumentMetaDataDto>>builder()
                              .success(true)
                              .message("All Document is here")
                              .data(documents)
                              .timestamp(LocalDateTime.now())
                              .build()
              );

    }

    @GetMapping("/user")
    @Operation(summary = "List all the uploaded Documents and their indexing status of the logged in user")
    public ResponseEntity<ApiResponse<List<DocumentMetaDataDto>>> getAllDocumentOfLoggedInUser(
            Authentication  authentication
    ){
        User user = (User) authentication.getPrincipal();
        List<DocumentMetaDataDto> documents =  documenMetaDataService.getAllDocumentsByUser(user);

        return  ResponseEntity.ok(
                ApiResponse.<List<DocumentMetaDataDto>>builder()
                        .success(true)
                        .message("All Document is here")
                        .data(documents)
                        .timestamp(LocalDateTime.now())
                        .build()
        );

    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a document and purge its vector embeddings from vector store")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(@PathVariable
                                                            UUID id){
        documenMetaDataService.deleteDocument(id);

        return ResponseEntity.ok(
                ApiResponse.<Void>
                                builder()
                        .success(true)
                        .message("Document deleted Successfully")
                        .data(null)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }
}
