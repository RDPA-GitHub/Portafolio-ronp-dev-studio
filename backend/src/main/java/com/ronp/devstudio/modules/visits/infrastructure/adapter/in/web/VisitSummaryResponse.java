package com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitStats;
import java.util.Comparator;
import java.util.List;

/** DTO de salida de {@code GET /api/v1/visits/summary}. Secciones ordenadas por vistas. */
public record VisitSummaryResponse(
        long views, long visitors, CountsDto today, String since, List<SectionDto> sections, List<DayDto> days) {

    public record CountsDto(long views, long visitors) {
        static CountsDto from(Counts counts) {
            return new CountsDto(counts.views(), counts.visitors());
        }
    }

    public record SectionDto(String key, long views, long visitors) {}

    public record DayDto(String date, long views, long visitors) {}

    public static VisitSummaryResponse from(VisitStats stats) {
        List<SectionDto> sections = stats.sections().entrySet().stream()
                .filter(e -> e.getKey() != Section.OTHER || e.getValue().views() > 0)
                .sorted(Comparator.comparingLong((java.util.Map.Entry<Section, Counts> e) -> e.getValue().views())
                        .reversed()
                        .thenComparing(e -> e.getKey().ordinal()))
                .map(e -> new SectionDto(e.getKey().key(), e.getValue().views(), e.getValue().visitors()))
                .toList();
        List<DayDto> days = stats.days().stream()
                .map(d -> new DayDto(d.day().toString(), d.counts().views(), d.counts().visitors()))
                .toList();
        return new VisitSummaryResponse(
                stats.total().views(),
                stats.total().visitors(),
                CountsDto.from(stats.today()),
                stats.since().toString(),
                sections,
                days);
    }
}
