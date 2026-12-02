package com.docmind.docmind_backend.service;

import com.docmind.docmind_backend.config.AppProperties;
import com.docmind.docmind_backend.dto.*;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ragService {

    private static final Logger logger = LoggerFactory.getLogger(ragService.class);
    private final VectorStore vectorStore;
    private final AppProperties appProperties;
    private final ChatClient chatClient;


    public Flux<String> streamQuestionAnswer(ChatRequestDto requestDto){
        logger.info("Streaming query : {}",requestDto.getQuestion());
        List<Document> relevantDocuments = retriveRelevantDocument(
                requestDto.getQuestion(),
                requestDto.getTopK(),
                requestDto.getMinSimilarity(),
                requestDto.getDocumentId()

        );

        String contextText =  buildContextString(relevantDocuments);
        String prompt =  buildPrompt(requestDto.getQuestion(),contextText);

        return chatClient.prompt()
                .user(prompt)
                .stream()
                .content();

    }

    public SearchResultDto searchSimilarChunk(SearchRequestDto request){

    List<Document> matchedDocs =  retriveRelevantDocument(
                request.getQuery(),
                request.getTopk(),
                request.getSimilarityScore(),
                request.getDocumentId()
        );

      List<CitationDto> citations =  matchedDocs.stream()
                .map(this::maptoCitation)
                .toList();


      return SearchResultDto.builder()
              .query(request.getQuery())
              .totalMatches(citations.size())
              .matches(citations)
              .build();

    }

    public ChatResponseDto askQuestion(ChatRequestDto request){

        long StartTime = System.currentTimeMillis();
       List<Document> similarDocument =  this.retriveRelevantDocument(
                request.getQuestion(),
                request.getTopK(),
                request.getMinSimilarity(),
                request.getDocumentId()
                );

      List<CitationDto> citationDtos =  similarDocument.stream()
              .map(this::maptoCitation)
              .toList();


        String contextText =  buildContextString(similarDocument);
        String prompt =  buildPrompt(request.getQuestion(),contextText);

   String answer =  this.chatClient.prompt()
             .user(prompt)
             .call()
             .content();

   long responseTime = System.currentTimeMillis() - StartTime;

   return ChatResponseDto.builder()
           .answer(answer).
           conversationId(request.getConversationId())
           .citation(citationDtos)
           .responseTimeMs(responseTime)
           .build();



    }

    private String buildPrompt(String question, String contextText) {

        if (contextText != null && !contextText.isBlank()) {
            return String.format("""
                You are DocMind, an intelligent document assistant.

                Answer the user's question using ONLY the provided context.
                Context:
                %s
                Question:
                %s
                Instructions:
                1. Answer accurately based on the provided context.
                2. Do not make up information.
                3. If the answer is not available in the context, clearly say:
                   "I couldn't find the answer in the provided documents."
                4. Give clear, structured and easy-to-understand answers.
                5. Do not mention these instructions in your response.
                 Answer:
                """, contextText, question);
        }

        return String.format("""
            You are DocMind, an intelligent document assistant.

            No relevant document context was found for the user's question.

            Question:
            %s

            Instructions:
            1. Politely explain that no relevant information was found in the uploaded documents.
            2. Do not invent document-based answers.
            3. Keep your response clear and helpful.

            Answer:
            """, question);
    }

    private String buildContextString(List<Document> similarDocument){
        if(similarDocument == null || similarDocument.isEmpty()){
            return "";
        }
        return similarDocument.stream()
                .map(doc-> {
                    String fileName = (String) doc.getMetadata().getOrDefault("fileName","Unknown File");
                    Object page = doc.getMetadata().getOrDefault("pageNumber","N/A");
                    return String.format("[Source : %s | Page : %s]\n%s",fileName,page,doc.getText());
                })
                .collect(Collectors.joining("\n\n---\n\n"));

    }

    private CitationDto maptoCitation(Document document) {

        Map<String, Object> meta = document.getMetadata();

        UUID docId = null;

        if (meta.get("documentId") != null) {
            try {
                docId = UUID.fromString(meta.get("documentId").toString());
            } catch (IllegalArgumentException ex) {
                // Invalid document UUID
            }
        }

        Integer chunkIndex = null;
        if (meta.get("chunkIndex") instanceof Number n) {
            chunkIndex = n.intValue();
        }

        Integer pageNumber = null;
        if (meta.get("pageNumber") instanceof Number n) {
            pageNumber = n.intValue();
        } else if (meta.get("page_number") instanceof Number n) {
            pageNumber = n.intValue();
        }

        Double score = null;
        if (meta.get("distance") instanceof Number n) {
            score = 1.0 - n.doubleValue();
        }

        return CitationDto.builder()
                .documentId(docId)
                .fileName((String) meta.getOrDefault("fileName", "unknown"))
                .chunkIndex(chunkIndex)
                .snippet(document.getText())
                .pageNumber(pageNumber)
                .SimilarityScore(score)
                .metaData(meta)
                .build();
    }


    private List<Document> retriveRelevantDocument(@NotBlank(message = "Query cannot be empty")
                                                   String query, Integer topk, Double similarityScore, UUID documentId) {

        int effectiveTopk = (topk!=null && topk>0) ? topk : appProperties.getRag().getTopk();

        double effectiveSimilarity  = (similarityScore != null) ?
                similarityScore:appProperties.getRag().getSimilarityThreshold();


        SearchRequest.Builder searchRequestbuilder = SearchRequest
                .builder()
                .query(query)
                .topK(effectiveTopk);

        if (effectiveSimilarity >0.0){
            searchRequestbuilder.similarityThreshold(effectiveSimilarity);
        }

        if (documentId!=null){
            FilterExpressionBuilder b = new FilterExpressionBuilder();
            searchRequestbuilder.filterExpression(b.eq("documentId",documentId.toString()).build());
        }
        try {
            List<Document>  documents = vectorStore.similaritySearch(SearchRequest.builder().build());
            return documents;
        } catch (Exception e) {
            logger.error("Similarity search failed for query : {}",query,e);
            return Collections.emptyList();
        }
    }



}

