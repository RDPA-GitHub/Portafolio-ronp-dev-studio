package com.ronp.devstudio.modules.visits.domain.model;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Resumen público: totales, hoy, por sección y la serie de los últimos días. */
public record VisitStats(LocalDate since, Counts total, Counts today, Map<Section, Counts> sections, List<DailyCount> days) {

    public VisitStats {
        Objects.requireNonNull(since, "since");
        Objects.requireNonNull(total, "total");
        Objects.requireNonNull(today, "today");
        sections = Map.copyOf(sections);
        days = List.copyOf(days);
    }
}
