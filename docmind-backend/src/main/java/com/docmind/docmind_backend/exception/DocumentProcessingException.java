package com.docmind.docmind_backend.exception;


public class DocumentProcessingException extends RuntimeException{

    public DocumentProcessingException(String message){
        super("Error in processing documents");
    }

    public DocumentProcessingException(String message,Throwable ex){
        super(message,ex);
    }

}
