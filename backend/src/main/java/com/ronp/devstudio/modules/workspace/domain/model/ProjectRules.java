package com.ronp.devstudio.modules.workspace.domain.model;

import com.ronp.devstudio.modules.workspace.domain.exception.WorkspaceException;
import java.text.Normalizer;

public final class ProjectRules {

    public static final int MAX_NAME = 80;
    /** Tamaño máximo del contenido de un proyecto (caracteres del JSON). */
    public static final int MAX_CONTENT = 1_048_576;
    public static final int MAX_PROJECTS_PER_APP = 200;
    public static final int MAX_PROJECTS_PER_APP_OWNER = 2_000;

    private ProjectRules() {}

    public static String name(String raw) {
        String clean = raw == null
                ? ""
                : Normalizer.normalize(raw, Normalizer.Form.NFC)
                        .replaceAll("\\p{Cntrl}", " ")
                        .replaceAll("\\s+", " ")
                        .strip();
        if (clean.isEmpty() || clean.codePointCount(0, clean.length()) > MAX_NAME) {
            throw new WorkspaceException("invalid-name", 400, "El nombre debe tener entre 1 y 80 caracteres");
        }
        return clean;
    }

    public static void checkContent(String content) {
        if (content == null || content.isEmpty()) {
            throw new WorkspaceException("invalid-content", 400, "El proyecto no tiene contenido");
        }
        if (content.length() > MAX_CONTENT) {
            throw new WorkspaceException("content-too-large", 413, "El proyecto supera 1 MB");
        }
    }

    public static int limit(boolean owner) {
        return owner ? MAX_PROJECTS_PER_APP_OWNER : MAX_PROJECTS_PER_APP;
    }
}
