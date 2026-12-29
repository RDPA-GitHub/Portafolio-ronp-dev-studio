package com.ronp.devstudio.modules.workspace.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.workspace.domain.exception.WorkspaceException;
import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = ProjectController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
public class WorkspaceExceptionHandler {

    @ExceptionHandler(WorkspaceException.class)
    public ResponseEntity<ProblemDetail> handle(WorkspaceException e, HttpServletRequest request) {
        HttpStatus status = HttpStatus.valueOf(e.status());
        ProblemDetail problem = ProblemDetails.of(status, e.code(), status.getReasonPhrase(), e.getMessage());
        problem.setProperty("code", e.code());
        ProblemDetails.addRequestId(problem, request);
        return ResponseEntity.status(status).body(problem);
    }
}
