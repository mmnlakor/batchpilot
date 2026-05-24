package com.batchpilot.shared.exception;

public class ResourceNotFoundException extends BatchPilotException {

    public ResourceNotFoundException(String resource, String id) {
        super("NOT_FOUND", resource + " not found: " + id);
    }
}
