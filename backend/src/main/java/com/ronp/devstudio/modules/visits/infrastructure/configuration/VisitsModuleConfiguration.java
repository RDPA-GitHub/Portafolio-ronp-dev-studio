package com.ronp.devstudio.modules.visits.infrastructure.configuration;

import com.ronp.devstudio.modules.visits.application.port.out.VisitCounterStore;
import com.ronp.devstudio.modules.visits.application.usecase.GetVisitStats;
import com.ronp.devstudio.modules.visits.application.usecase.RecordVisit;
import com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web.VisitGuard;
import com.ronp.devstudio.modules.visits.infrastructure.adapter.out.file.FileVisitCounterStore;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Ensambla el módulo visits: el dominio y la aplicación no conocen Spring; se conectan aquí. */
@Configuration(proxyBeanMethods = false)
public class VisitsModuleConfiguration {

    @Bean
    Clock visitsClock(VisitsProperties properties) {
        return Clock.system(ZoneId.of(properties.zone()));
    }

    @Bean(destroyMethod = "close")
    FileVisitCounterStore visitCounterStore(VisitsProperties properties, Clock visitsClock) {
        return new FileVisitCounterStore(
                properties.file(), properties.flushInterval(), properties.retainDays(), visitsClock);
    }

    @Bean
    RecordVisit recordVisit(VisitCounterStore store, Clock visitsClock) {
        return new RecordVisit(store, visitsClock);
    }

    @Bean
    GetVisitStats getVisitStats(VisitCounterStore store, Clock visitsClock, VisitsProperties properties) {
        return new GetVisitStats(store, visitsClock, properties.summaryDays());
    }

    @Bean
    VisitGuard visitGuard(Clock visitsClock, VisitsProperties properties) {
        return new VisitGuard(visitsClock, properties.maxPerOrigin(), properties.originWindow().toMillis());
    }
}
