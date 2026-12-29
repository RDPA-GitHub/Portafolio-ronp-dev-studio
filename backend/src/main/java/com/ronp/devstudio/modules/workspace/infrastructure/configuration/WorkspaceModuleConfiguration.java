package com.ronp.devstudio.modules.workspace.infrastructure.configuration;

import com.ronp.devstudio.modules.workspace.application.usecase.ProjectService;
import com.ronp.devstudio.modules.workspace.infrastructure.adapter.in.web.ProjectContentCodec;
import com.ronp.devstudio.modules.workspace.infrastructure.adapter.out.persistence.JdbcSavedProjectRepository;
import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.json.JsonMapper;

@Configuration(proxyBeanMethods = false)
public class WorkspaceModuleConfiguration {

    @Bean
    ProjectService projectService(JdbcClient jdbc) {
        return new ProjectService(new JdbcSavedProjectRepository(jdbc), Clock.systemUTC());
    }

    @Bean
    ProjectContentCodec projectContentCodec(JsonMapper mapper) {
        return new ProjectContentCodec(mapper);
    }
}
