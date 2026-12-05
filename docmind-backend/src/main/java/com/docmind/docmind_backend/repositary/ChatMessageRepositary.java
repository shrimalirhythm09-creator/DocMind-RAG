package com.docmind.docmind_backend.repositary;

import com.docmind.docmind_backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ChatMessageRepositary extends JpaRepository<ChatMessage, Long> {

    @Query(value = """
            SELECT *
            FROM chat_messages
            WHERE conversation_id = :conversationId
            ORDER BY created_at DESC
            LIMIT :lastN
            """, nativeQuery = true)
    List<ChatMessage> findLastNMessage(
            @Param("conversationId") String conversationId,
            @Param("lastN") int lastN
    );

    void deleteByConversation_Id(String conversationId);
}