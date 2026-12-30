package com.ronp.devstudio.modules.workspace.domain.model;

import java.util.Arrays;
import java.util.Optional;

/** Aplicaciones que guardan proyectos. La clave coincide con el id del catálogo del frontend. */
public enum AppId {
    FLOW_DIAGRAM("flowDiagram"),
    MARKDOWN_PDF("markdownPdf"),
    UNIT_CONVERTER("unitConverter"),
    CAD_3D("cad3d");

    private final String key;

    AppId(String key) {
        this.key = key;
    }

    public String key() {
        return key;
    }

    public static Optional<AppId> fromKey(String key) {
        return Arrays.stream(values()).filter(a -> a.key.equals(key)).findFirst();
    }
}
