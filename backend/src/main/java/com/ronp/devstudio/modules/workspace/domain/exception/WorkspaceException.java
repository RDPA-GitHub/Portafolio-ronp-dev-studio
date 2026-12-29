package com.ronp.devstudio.modules.workspace.domain.exception;

/** Error de negocio de proyectos guardados; {@code status} es el código HTTP sugerido. */
public class WorkspaceException extends RuntimeException {

    private final String code;
    private final int status;

    public WorkspaceException(String code, int status, String message) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public String code() {
        return code;
    }

    public int status() {
        return status;
    }

    public static WorkspaceException notFound() {
        return new WorkspaceException("project-not-found", 404, "El proyecto no existe");
    }

    public static WorkspaceException conflict() {
        return new WorkspaceException("version-conflict", 409,
                "El proyecto cambió en otra pestaña o equipo. Recárgalo antes de guardar.");
    }

    public static WorkspaceException limit(int max) {
        return new WorkspaceException("project-limit", 409,
                "Llegaste al máximo de " + max + " proyectos en esta aplicación. Elimina alguno para guardar más.");
    }
}
