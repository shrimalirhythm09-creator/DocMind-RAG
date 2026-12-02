package com.docmind.docmind_backend.controller;

import com.docmind.docmind_backend.dto.*;
import com.docmind.docmind_backend.service.ragService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/v1/chat")
@Tag(
        name = "Chat Management",
        description = "All chat related apis goes here"
)
@RequiredArgsConstructor
public class ChatController {

    private final ragService ragService;


    @PostMapping("/query")
    public ResponseEntity<ApiResponse<ChatResponseDto>> askQuestion(
          @Valid @RequestBody ChatRequestDto requestDto
    ){
    ChatResponseDto responseDto =  ragService.askQuestion(requestDto);
      return ResponseEntity.ok(
              ApiResponse.<ChatResponseDto>
                      builder()
                      .success(true)
                      .message(null)
                      .data(responseDto)
                      .timestamp(LocalDateTime.now())
                      .build()
      );
    }

    @PostMapping("/{stream}")
    public Flux<String> streamQuestion(
            @RequestBody ChatRequestDto requestDto
    ){
        return ragService.streamQuestionAnswer(requestDto);
    }

    @PostMapping("/search/similarity")
    public ResponseEntity<ApiResponse<SearchResultDto>> searchSimilar(@RequestBody SearchRequestDto requestDto){
        SearchResultDto resultDto = ragService.searchSimilarChunk(requestDto);
        return ResponseEntity.ok(
                ApiResponse.<SearchResultDto>
                                builder()
                        .success(true)
                        .message(null)
                        .data(resultDto)
                        .timestamp(LocalDateTime.now())
                        .build()
        );
    }
}
