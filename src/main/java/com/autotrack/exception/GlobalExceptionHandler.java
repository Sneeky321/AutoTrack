package com.autotrack.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler{

    @ExceptionHandler(VehicleNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleVehicleNotFound(
            VehicleNotFoundException exception){

        Map<String, String> response = Map.of(
                "message", exception.getMessage()
        );

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(ServiceRecordNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleServiceRecordNotFound(
            ServiceRecordNotFoundException exception){

        Map<String, String> response = Map.of(
                "message", exception.getMessage()
        );

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(MaintenanceReminderNotFound.class)
    public ResponseEntity<Map<String, String>> handleMaintenanceReminderNotFound(
            MaintenanceReminderNotFound exception){

        Map<String, String> response = Map.of(
                "message", exception.getMessage()
        );

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(DuplicateRegistrationNumberException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateRegistrationNumber(
            DuplicateRegistrationNumberException exception){

        return ResponseEntity.badRequest().body(
                Map.of("message", exception.getMessage())
        );
    }
}
