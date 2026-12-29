package com.ronp.devstudio.modules.workspace.application.port.out;

import com.ronp.devstudio.modules.workspace.domain.model.AppId;
import com.ronp.devstudio.modules.workspace.domain.model.ProjectSummary;
import com.ronp.devstudio.modules.workspace.domain.model.SavedProject;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Todas las operaciones reciben el dueño: no existe forma de leer proyectos ajenos. */
public interface SavedProjectRepository {

    List<ProjectSummary> list(UUID ownerId, AppId app);

    Optional<SavedProject> find(UUID ownerId, AppId app, UUID id);

    /** Inserta si el dueño no superó el límite (atómico); false si lo superó. */
    boolean insertWithinLimit(SavedProject project, int limit);

    /** Actualiza si la versión coincide; devuelve la nueva versión o vacío si no existe / no coincide. */
    Optional<Integer> update(UUID ownerId, AppId app, UUID id, int expectedVersion, String name, String content, Instant now);

    boolean exists(UUID ownerId, AppId app, UUID id);

    boolean delete(UUID ownerId, AppId app, UUID id);
}
