package com.ronp.devstudio.modules.workspace.application.usecase;

import com.ronp.devstudio.modules.workspace.application.port.out.SavedProjectRepository;
import com.ronp.devstudio.modules.workspace.domain.exception.WorkspaceException;
import com.ronp.devstudio.modules.workspace.domain.model.AppId;
import com.ronp.devstudio.modules.workspace.domain.model.ProjectRules;
import com.ronp.devstudio.modules.workspace.domain.model.ProjectSummary;
import com.ronp.devstudio.modules.workspace.domain.model.SavedProject;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Proyectos guardados de un usuario en una aplicación. Guardar es siempre una acción explícita. */
public class ProjectService {

    private final SavedProjectRepository repository;
    private final Clock clock;

    public ProjectService(SavedProjectRepository repository, Clock clock) {
        this.repository = Objects.requireNonNull(repository);
        this.clock = Objects.requireNonNull(clock);
    }

    public List<ProjectSummary> list(UUID owner, AppId app) {
        return repository.list(owner, app);
    }

    public SavedProject get(UUID owner, AppId app, UUID id) {
        return repository.find(owner, app, id).orElseThrow(WorkspaceException::notFound);
    }

    public SavedProject create(UUID owner, boolean isOwnerRole, AppId app, String rawName, String content) {
        String name = ProjectRules.name(rawName);
        ProjectRules.checkContent(content);
        Instant now = clock.instant();
        SavedProject project = new SavedProject(UUID.randomUUID(), owner, app, name, content, 1, now, now);
        int limit = ProjectRules.limit(isOwnerRole);
        if (!repository.insertWithinLimit(project, limit)) {
            throw WorkspaceException.limit(limit);
        }
        return project;
    }

    /** Guarda cambios sobre la versión que el usuario tenía abierta; si cambió en otro lugar, 409. */
    public SavedProject update(UUID owner, AppId app, UUID id, int expectedVersion, String rawName, String content) {
        String name = ProjectRules.name(rawName);
        ProjectRules.checkContent(content);
        Instant now = clock.instant();
        repository.update(owner, app, id, expectedVersion, name, content, now).orElseThrow(() ->
                repository.exists(owner, app, id) ? WorkspaceException.conflict() : WorkspaceException.notFound());
        return get(owner, app, id);
    }

    public void delete(UUID owner, AppId app, UUID id) {
        if (!repository.delete(owner, app, id)) {
            throw WorkspaceException.notFound();
        }
    }
}
