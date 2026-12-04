package com.docmind.docmind_backend.service;

import com.docmind.docmind_backend.config.AppProperties;
import com.docmind.docmind_backend.entity.DocumentMetaData;
import com.docmind.docmind_backend.entity.DocumentStatus;
import com.docmind.docmind_backend.exception.DocumentProcessingException;
import com.docmind.docmind_backend.repositary.DocumentMetaDataRepo;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
@RequiredArgsConstructor
public class IngestionService {

    private static final Logger logger = LoggerFactory.getLogger(IngestionService.class);
     private final DocumentMetaDataRepo documentMetaDataRepo;
     private final VectorStore vectorStore;
     private final AppProperties appProperties;

    public int ingest(DocumentMetaData metaData, List<Document> parseDocs) {
    logger.info("Ingesting document [id={},name={},pages={}]",
            metaData.getId(),metaData.getFileName(),metaData.getFileSize());

    try {
           metaData.setStatus(DocumentStatus.PROCESSING);
           metaData.setTotalPages(parseDocs.size());

        TokenTextSplitter tokenTextSplitter  = TokenTextSplitter.builder()
                .withChunkSize(appProperties.getRag().getChunkSize())
                .withMinChunkSizeChars(appProperties.getRag().getMinChunkSizeChars())
                .withMinChunkLengthToEmbed(appProperties.getRag().getMinChunkLengthToEmbed())
                .withMaxNumChunks(appProperties.getRag().getMaxNumChunk())
                .withKeepSeparator(true)
                .build();

       List<Document> chunks =  tokenTextSplitter.apply(parseDocs);

       if (chunks.isEmpty()){
           metaData.setStatus(DocumentStatus.FAILED);
           metaData.setErrorMessage("Document appears to be empty or unscannable");
           documentMetaDataRepo.save(metaData);

           return 0;
       }

       List<Document> enrichedChunks = new ArrayList<>();
       for (int i =0;i<chunks.size();i++){
           Document chunk = chunks.get(i);
           Map<String,Object> enrichedMetaData = new HashMap<>(chunk.getMetadata());
           enrichedMetaData.put("documentId",metaData.getId().toString());
           enrichedMetaData.put("fileName",metaData.getFileName());
           enrichedMetaData.put("contentType",metaData.getContentType());
           enrichedMetaData.put("chunkIndex",i);
           enrichedMetaData.put("userId",metaData.getUser().getId().toString());

           Object pageNumber = chunk.getMetadata().get("page_number");
           if (pageNumber==null){
               pageNumber = chunk.getMetadata().get("pageNumber");
           }
           if (pageNumber!=null){
               enrichedMetaData.put("pageNumber",pageNumber);
           }

           Document enrichedDoc = new Document(chunk.getText(),enrichedMetaData);
           enrichedChunks.add(enrichedDoc);
       }

       logger.info("Writing {} vector chunks to PgVectorStore for document : {}",
               enrichedChunks.size(),metaData.getFileName());

       vectorStore.add(enrichedChunks);
        metaData.setStatus(DocumentStatus.INDEXED);
        metaData.setTotalChunks(enrichedChunks.size());
        metaData.setErrorMessage(null);

        documentMetaDataRepo.save(metaData);

        logger.info("Successfully indexed document [id={}, name={}, chunks={}]",
                metaData.getId(),metaData.getFileName(),enrichedChunks.size());

        return  enrichedChunks.size();

    }catch (Exception ex){
        logger.error("Failed to ingest document into vector store : {}",metaData.getFileName(),ex);
        metaData.setStatus(DocumentStatus.FAILED);
        metaData.setErrorMessage(ex.getMessage());
        documentMetaDataRepo.save(metaData);
        throw new DocumentProcessingException("Failed to index document : " + ex.getMessage(),ex);
    }

    }
}
