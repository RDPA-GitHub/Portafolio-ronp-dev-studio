package com.ronp.devstudio.modules.visits.domain.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Objects;
import java.util.TreeMap;

/**
 * Libro de visitas inmutable: totales, por sección y por día (solo los últimos {@code retainDays}).
 * Cada registro devuelve un libro nuevo, así el almacén puede publicar instantáneas sin bloqueos.
 */
public final class VisitLedger {

    private final LocalDate since;
    private final Counts total;
    private final Map<Section, Counts> sections;
    private final NavigableMap<LocalDate, Counts> daily;

    public VisitLedger(LocalDate since, Counts total, Map<Section, Counts> sections, Map<LocalDate, Counts> daily) {
        this.since = Objects.requireNonNull(since, "since");
        this.total = Objects.requireNonNull(total, "total");
        EnumMap<Section, Counts> copy = new EnumMap<>(Section.class);
        for (Section section : Section.values()) {
            copy.put(section, sections.getOrDefault(section, Counts.ZERO));
        }
        this.sections = Collections.unmodifiableMap(copy);
        this.daily = Collections.unmodifiableNavigableMap(new TreeMap<>(daily));
    }

    public static VisitLedger empty(LocalDate since) {
        return new VisitLedger(since, Counts.ZERO, Map.of(), Map.of());
    }

    public VisitLedger record(VisitEvent event, int retainDays) {
        if (retainDays < 1) {
            throw new IllegalArgumentException("retainDays debe ser al menos 1");
        }
        EnumMap<Section, Counts> nextSections = new EnumMap<>(sections);
        nextSections.merge(event.section(), Counts.ZERO.plus(event.newSectionVisitorToday()), (a, b) -> a.plus(
                event.newSectionVisitorToday()));
        TreeMap<LocalDate, Counts> nextDaily = new TreeMap<>(daily);
        nextDaily.merge(event.day(), Counts.ZERO.plus(event.newVisitorToday()), (a, b) -> a.plus(event.newVisitorToday()));
        // Conserva solo la ventana reciente: el detalle diario no crece sin límite.
        nextDaily.headMap(event.day().minusDays(retainDays - 1L), false).clear();
        LocalDate first = event.day().isBefore(since) ? event.day() : since;
        return new VisitLedger(first, total.plus(event.newVisitorToday()), nextSections, nextDaily);
    }

    /** Los últimos {@code days} días hasta {@code today} (inclusive), con ceros en los días sin visitas. */
    public List<DailyCount> lastDays(LocalDate today, int days) {
        List<DailyCount> out = new ArrayList<>(days);
        for (int i = days - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            out.add(new DailyCount(day, daily.getOrDefault(day, Counts.ZERO)));
        }
        return List.copyOf(out);
    }

    public LocalDate since() {
        return since;
    }

    public Counts total() {
        return total;
    }

    public Map<Section, Counts> sections() {
        return sections;
    }

    public NavigableMap<LocalDate, Counts> daily() {
        return daily;
    }
}
