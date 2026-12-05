package com.docmind.docmind_backend.repositary;

import com.docmind.docmind_backend.entity.ChatMessage;
import com.docmind.docmind_backend.entity.Conversation;
import com.docmind.docmind_backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import javax.swing.text.html.Option;
import java.util.List;
import java.util.Optional;

public interface ConversationRepositary extends JpaRepository<Conversation,String > {

    List<Conversation> findByUserOrderByUpdatedAtDesc(User user);
    Optional<Conversation> findByIdAndUser(String id,User user);
    void deleteByIdAndUser(String id,User user);


}
