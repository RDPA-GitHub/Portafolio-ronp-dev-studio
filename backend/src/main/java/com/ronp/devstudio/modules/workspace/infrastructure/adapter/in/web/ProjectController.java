package com.ronp.devstudio.modules.workspace.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.workspace.application.usecase.ProjectService;
import com.ronp.devstudio.modules.workspace.domain.exception.WorkspaceException;
import com.ronp.devstudio.modules.workspace.domain.model.AppId;
import com.ronp.devstudio.modules.workspace.domain.model.ProjectSummary;
import com.ronp.devstudio.modules.workspace.domain.model.SavedProject;
import com.ronp.devstudio.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

/** Proyectos guardados del usuario en una aplicación: {@code /api/v1/apps/{app}/projects}. */
@RestController
@RequestMapping("/api/v1/apps/{app}/projects")
public class ProjectController {

    public record SaveRequest(@NotBlank @Size(max = 200) String name, @NotNull JsonNode content) {}

    public record UpdateRequest(
            @NotBlank @Size(max = 200) String name, @NotNull JsonNode content, @NotNull @Min(1) Integer version) {}

    public record SummaryResponse(UUID id, String name, int size, int version, Instant createdAt, Instant updatedAt) {

        static SummaryResponse from(ProjectSummary s) {
            return new SummaryResponse(s.id(), s.name(), s.size(), s.version(), s.createdAt(), s.updatedAt());
        }

        static SummaryResponse from(SavedProject p) {
            return new SummaryResponse(p.id(), p.name(), p.size(), p.version(), p.createdAt(), p.updatedAt());
        }
    }

    public record ProjectResponse(
            UUID id, String name, int version, Instant createdAt, Instant updatedAt, JsonNode content) {}

    private final ProjectService projects;
    private final ProjectContentCodec codec;

    public ProjectController(ProjectService projects, ProjectContentCodec codec) {
        this.projects = projects;
        this.codec = codec;
    }

    @GetMapping
    public ResponseEntity<List<SummaryResponse>> list(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable String app) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(projects.list(user.id(), appId(app)).stream().map(SummaryResponse::from).toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectResponse> get(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable String app, @PathVariable UUID id) {
        SavedProject p = projects.get(user.id(), appId(app), id);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new ProjectResponse(p.id(), p.name(), p.version(), p.createdAt(), p.updatedAt(),
                        codec.read(p.content())));
    }

    @PostMapping
    public ResponseEntity<SummaryResponse> create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String app,
            @Valid @RequestBody SaveRequest body) {
        SavedProject p = projects.create(user.id(), user.isOwner(), appId(app), body.name(), codec.write(body.content()));
        return ResponseEntity.status(HttpStatus.CREATED).body(SummaryResponse.from(p));
    }

    @PutMapping("/{id}")
    public SummaryResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String app,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateRequest body) {
        return SummaryResponse.from(projects.update(
                user.id(), appId(app), id, body.version(), body.name(), codec.write(body.content())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable String app, @PathVariable UUID id) {
        projects.delete(user.id(), appId(app), id);
        return ResponseEntity.noContent().build();
    }

    private static AppId appId(String key) {
        return AppId.fromKey(key).orElseThrow(() -> new WorkspaceException("unknown-app", 404, "La aplicación no existe"));
    }
}
