-- RONP Dev Studio · V1: cuentas de usuario, tokens de un solo uso y proyectos guardados por aplicación.
-- Esquema devstudio (lo crea infrastructure/postgres/crear-base.sh). El rol de la aplicación solo tiene DML.

create table user_account (
    id                  uuid primary key,
    email               varchar(254) not null,
    display_name        varchar(80)  not null,
    password_hash       varchar(255) not null,
    role                varchar(16)  not null check (role in ('OWNER', 'USER')),
    plan                varchar(32)  not null default 'free',
    status              varchar(16)  not null check (status in ('PENDING', 'ACTIVE', 'DISABLED')),
    locale              varchar(5)   not null default 'es' check (locale in ('es', 'en')),
    failed_logins       integer      not null default 0 check (failed_logins >= 0),
    locked_until        timestamptz,
    credentials_version integer      not null default 0,
    created_at          timestamptz  not null,
    updated_at          timestamptz  not null,
    email_verified_at   timestamptz,
    last_login_at       timestamptz,
    constraint user_account_email_uq unique (email),
    constraint user_account_email_lower_ck check (email = lower(email))
);

comment on table user_account is 'Cuentas de las aplicaciones. Correo normalizado en minúsculas; contraseña con Argon2id.';
comment on column user_account.plan is 'owner (libre) o free; preparado para afiliaciones o cobros futuros.';

create table account_token (
    token_hash bytea        primary key check (octet_length(token_hash) = 32),
    user_id    uuid         not null references user_account (id) on delete cascade,
    purpose    varchar(16)  not null check (purpose in ('VERIFY_EMAIL', 'RESET_PASSWORD')),
    expires_at timestamptz  not null,
    created_at timestamptz  not null,
    used_at    timestamptz
);

comment on table account_token is 'Tokens de un solo uso (verificación y restablecimiento). Solo se guarda su SHA-256.';
create index account_token_user_idx on account_token (user_id, purpose);
create index account_token_expires_idx on account_token (expires_at);

create table app_project (
    id           uuid         primary key,
    user_id      uuid         not null references user_account (id) on delete cascade,
    app          varchar(32)  not null,
    name         varchar(80)  not null,
    content      jsonb        not null,
    content_size integer      not null check (content_size between 1 and 1048576),
    version      integer      not null check (version >= 1),
    created_at   timestamptz  not null,
    updated_at   timestamptz  not null
);

comment on table app_project is 'Proyectos guardados explícitamente por cada usuario en cada aplicación (su historial).';
create index app_project_owner_idx on app_project (user_id, app, updated_at desc);
