package com.ronp.devstudio.modules.visits.domain.model;

import java.util.Arrays;
import java.util.Optional;

/** Secciones públicas del sitio que se cuentan. La clave es la misma que usa el frontend. */
public enum Section {
    HOME("home"),
    ABOUT("about"),
    SKILLS("skills"),
    PROJECTS("projects"),
    APPS("apps"),
    SERVICES("services"),
    EXPERIENCE("experience"),
    TECH_LAB("techLab"),
    CONTACT("contact"),
    OTHER("other");

    private final String key;

    Section(String key) {
        this.key = key;
    }

    public String key() {
        return key;
    }

    public static Optional<Section> fromKey(String key) {
        return Arrays.stream(values()).filter(s -> s.key.equals(key)).findFirst();
    }
}
