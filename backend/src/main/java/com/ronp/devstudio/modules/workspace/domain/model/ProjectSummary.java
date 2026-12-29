package com.ronp.devstudio.modules.workspace.domain.model;

import java.time.Instant;
import java.util.UUID;

/** Entrada del historial (sin el contenido). */
public record ProjectSummary(UUID id, String name, int size, int version, Instant createdAt, Instant updatedAt) {}
