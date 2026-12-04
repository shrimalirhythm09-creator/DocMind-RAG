package com.docmind.docmind_backend.service;

import com.docmind.docmind_backend.dto.DocumentMetaDataDto;
import com.docmind.docmind_backend.dto.DocumentResponseDto;
import com.docmind.docmind_backend.entity.DocumentMetaData;
import com.docmind.docmind_backend.entity.DocumentStatus;
import com.docmind.docmind_backend.entity.User;
import com.docmind.docmind_backend.exception.DocumentProcessingException;
import com.docmind.docmind_backend.exception.GlobalExceptionHandler;
import com.docmind.docmind_backend.exception.ResourceNotFoundException;
import com.docmind.docmind_backend.repositary.DocumentMetaDataRepo;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RequiredArgsConstructor
@Service
public class DocumenMetaDataService {

    private static final Logger logger = LoggerFactory.getLogger(DocumenMetaDataService.class);

    private final DocumentMetaDataRepo  documentMetaDataRepo;
    private final ParserService parserService;
    private final IngestionService  ingestionService;
    private final JdbcTemplate jdbcTemplate;
    private final ModelMapper modelMapper;


    @Transactional
    public DocumentResponseDto uploadAndProcess(MultipartFile file, User user) {
     String fileName =  file.getOriginalFilename() != null ? file.getOriginalFilename():"document";
     String contentType =file.getContentType() != null ? file.getContentType() : "application/octal-stream";

       DocumentMetaData documentMetaData =  DocumentMetaData
                .builder()
                .fileName(fileName)
                .contentType(contentType)
                .status(DocumentStatus.UPLOADING)
                .fileSize(file.getSize())
                .createdAt(LocalDateTime.now())
                .user(user)
                .build();

              DocumentMetaData savedDocumentMetaData =  documentMetaDataRepo.save(documentMetaData);
          List<Document>parseDocs = null;
          int chunksCreated = 0;

             try {
                 //parse the file
                 parseDocs = parserService.parse(file);

                 //ingest service
                  chunksCreated = ingestionService.ingest(savedDocumentMetaData,parseDocs);
             }catch (DocumentProcessingException e){
                 documentMetaDataRepo.delete(documentMetaData);
             }

              return DocumentResponseDto.builder()
                      .id(documentMetaData.getId())
                      .fileName(documentMetaData.getFileName())
                      .fileSize(documentMetaData.getFileSize())
                      .chunksCreated(chunksCreated)
                      .status(documentMetaData.getStatus())
                      .message("Document successfully processed and indexed")
                      .userId(user.getId())
                      .build();

    }


    public List<DocumentResponseDto> uploadMultipleDocuments(List<MultipartFile> files,User user) {

        List<DocumentResponseDto> responseDtos  = new ArrayList<>();

        for (MultipartFile file : files){
            DocumentResponseDto result = this.uploadAndProcess(file,user);
            responseDtos.add(result);

        }

        return responseDtos;
    }


    public List<DocumentMetaDataDto>getAllDocumentsByUser(User user){
        List<DocumentMetaDataDto> documents  =documentMetaDataRepo.findByUserOrderByCreatedAtDesc(user);
        return documents.stream()
                .map(documentMetaData -> modelMapper.map(documentMetaData,DocumentMetaDataDto.class))
                .toList();

    }

    public List<DocumentMetaDataDto> getAllDocuments() {
      List<DocumentMetaData>allDocuments  = documentMetaDataRepo.findAllByOrderByCreatedAtDesc();
     return allDocuments.stream()
              .map(documentMetaData -> modelMapper.map(documentMetaData,DocumentMetaDataDto.class))
              .toList();
    }


    public DocumentMetaDataDto getDocumentById(UUID id){
    DocumentMetaData data  =  documentMetaDataRepo.findById(id).orElseThrow(() ->
            new ResourceNotFoundException("Document with given id not found"));
    return modelMapper.map(data,DocumentMetaDataDto.class);
    }


    @Transactional
    public void deleteDocument(UUID id) {
        DocumentMetaData data  =  documentMetaDataRepo.findById(id).orElseThrow(() ->
                new ResourceNotFoundException("Document with given id not found"));
        documentMetaDataRepo.delete(data);

        try {
            String deleteVectorSql = "DELETE FROM vector_store WHERE metadata ->>'documentId = ?";
            int deltedCount = jdbcTemplate.update(deleteVectorSql,id.toString());
            logger.info("Delted {} vector chunks for document id {} ",deltedCount,id);
        } catch (Exception e) {
            logger.warn("Could not delete vector from vector store directly :{} ",e.getMessage());
        }
    }
}
