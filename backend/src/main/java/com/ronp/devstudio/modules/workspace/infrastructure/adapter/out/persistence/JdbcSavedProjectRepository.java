package com.ronp.devstudio.modules.workspace.infrastructure.adapter.out.persistence;

import com.ronp.devstudio.modules.workspace.application.port.out.SavedProjectRepository;
import com.ronp.devstudio.modules.workspace.domain.model.AppId;
import com.ronp.devstudio.modules.workspace.domain.model.ProjectSummary;
import com.ronp.devstudio.modules.workspace.domain.model.SavedProject;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Proyectos en PostgreSQL (tabla app_project, contenido jsonb). Cada consulta filtra por dueño. */
public class JdbcSavedProjectRepository implements SavedProjectRepository {

    private final JdbcClient jdbc;

    public JdbcSavedProjectRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<ProjectSummary> list(UUID ownerId, AppId app) {
        return jdbc.sql("""
                        select id, name, content_size, version, created_at, updated_at from app_project
                        where user_id = :owner and app = :app order by updated_at desc
                        """)
                .param("owner", ownerId)
                .param("app", app.key())
                .query((rs, i) -> new ProjectSummary(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getInt("content_size"), rs.getInt("version"), instant(rs, "created_at"),
                        instant(rs, "updated_at")))
                .list();
    }

    @Override
    public Optional<SavedProject> find(UUID ownerId, AppId app, UUID id) {
        return jdbc.sql("""
                        select id, user_id, name, content::text as content, version, created_at, updated_at
                        from app_project where id = :id and user_id = :owner and app = :app
                        """)
                .param("id", id)
                .param("owner", ownerId)
                .param("app", app.key())
                .query((rs, i) -> new SavedProject(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class),
                        app, rs.getString("name"), rs.getString("content"), rs.getInt("version"),
                        instant(rs, "created_at"), instant(rs, "updated_at")))
                .optional();
    }

    @Override
    public boolean insertWithinLimit(SavedProject p, int limit) {
        // El conteo y la inserción van en una sola sentencia: dos guardados simultáneos no saltan el límite
        // por más de una fila (aceptable) y no hace falta bloquear la tabla.
        return jdbc.sql("""
                        insert into app_project (id, user_id, app, name, content, content_size, version, created_at, updated_at)
                        select :id, :owner, :app, :name, cast(:content as jsonb), :size, :version, :created, :updated
                        where (select count(*) from app_project where user_id = :owner and app = :app) < :limit
                        """)
                        .param("id", p.id())
                        .param("owner", p.ownerId())
                        .param("app", p.app().key())
                        .param("name", p.name())
                        .param("content", p.content())
                        .param("size", p.size())
                        .param("version", p.version())
                        .param("created", ts(p.createdAt()))
                        .param("updated", ts(p.updatedAt()))
                        .param("limit", limit)
                        .update()
                == 1;
    }

    @Override
    public Optional<Integer> update(
            UUID ownerId, AppId app, UUID id, int expectedVersion, String name, String content, Instant now) {
        return jdbc.sql("""
                        update app_project set name = :name, content = cast(:content as jsonb), content_size = :size,
                          version = version + 1, updated_at = :now
                        where id = :id and user_id = :owner and app = :app and version = :expected
                        returning version
                        """)
                .param("name", name)
                .param("content", content)
                .param("size", content.length())
                .param("now", ts(now))
                .param("id", id)
                .param("owner", ownerId)
                .param("app", app.key())
                .param("expected", expectedVersion)
                .query((rs, i) -> rs.getInt("version"))
                .optional();
    }

    @Override
    public boolean exists(UUID ownerId, AppId app, UUID id) {
        return jdbc.sql("select 1 from app_project where id = :id and user_id = :owner and app = :app")
                .param("id", id)
                .param("owner", ownerId)
                .param("app", app.key())
                .query((rs, i) -> 1)
                .optional()
                .isPresent();
    }

    @Override
    public boolean delete(UUID ownerId, AppId app, UUID id) {
        return jdbc.sql("delete from app_project where id = :id and user_id = :owner and app = :app")
                        .param("id", id)
                        .param("owner", ownerId)
                        .param("app", app.key())
                        .update()
                == 1;
    }

    private static OffsetDateTime ts(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        return rs.getObject(column, OffsetDateTime.class).toInstant();
    }
}
