package com.ronp.devstudio.modules.workspace.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.workspace.domain.exception.WorkspaceException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** El contenido llega como JSON (validado por Jackson) y se guarda como texto JSON; solo objetos. */
public class ProjectContentCodec {

    private final JsonMapper mapper;

    public ProjectContentCodec(JsonMapper mapper) {
        this.mapper = mapper;
    }

    public String write(JsonNode content) {
        if (content == null || !content.isObject()) {
            throw new WorkspaceException("invalid-content", 400, "El contenido debe ser un objeto JSON");
        }
        return mapper.writeValueAsString(content);
    }

    public JsonNode read(String content) {
        return mapper.readTree(content);
    }
}
