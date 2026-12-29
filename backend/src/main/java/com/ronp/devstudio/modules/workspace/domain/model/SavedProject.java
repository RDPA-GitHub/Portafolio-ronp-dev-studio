package com.ronp.devstudio.modules.workspace.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Proyecto guardado. {@code content} es el documento de la aplicación (JSON validado en el borde);
 * {@code version} crece en cada guardado y evita pisar cambios hechos en otra pestaña.
 */
public record SavedProject(
        UUID id, UUID ownerId, AppId app, String name, String content, int version, Instant createdAt, Instant updatedAt) {

    public SavedProject {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(ownerId, "ownerId");
        Objects.requireNonNull(app, "app");
        Objects.requireNonNull(name, "name");
        Objects.requireNonNull(content, "content");
        Objects.requireNonNull(createdAt, "createdAt");
        Objects.requireNonNull(updatedAt, "updatedAt");
    }

    public int size() {
        return content.length();
    }
}
