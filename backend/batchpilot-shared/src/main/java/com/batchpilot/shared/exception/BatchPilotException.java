package com.batchpilot.shared.exception;

public class BatchPilotException extends RuntimeException {

    private final String code;

    public BatchPilotException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
