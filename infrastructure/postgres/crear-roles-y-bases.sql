-- RONP Dev Studio · roles y bases exclusivas (ADR-0004).
-- Lo ejecuta crear-base.sh como superusuario de PostgreSQL; las contraseñas llegan como variables
-- de psql (owner_password, app_password, test_password) y nunca se escriben en este archivo.
-- Idempotente: crea lo que falta y vuelve a fijar las contraseñas del archivo de entorno.
\set ON_ERROR_STOP on

SELECT 'CREATE ROLE ronp_dev_studio_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ronp_dev_studio_owner') \gexec
SELECT 'CREATE ROLE ronp_dev_studio_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ronp_dev_studio_app') \gexec
SELECT 'CREATE ROLE ronp_dev_studio_test LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ronp_dev_studio_test') \gexec

SELECT format('ALTER ROLE ronp_dev_studio_owner PASSWORD %L', :'owner_password') \gexec
SELECT format('ALTER ROLE ronp_dev_studio_app PASSWORD %L', :'app_password') \gexec
SELECT format('ALTER ROLE ronp_dev_studio_test PASSWORD %L', :'test_password') \gexec

SELECT 'CREATE DATABASE ronp_dev_studio OWNER ronp_dev_studio_owner ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ronp_dev_studio') \gexec
SELECT 'CREATE DATABASE ronp_dev_studio_test OWNER ronp_dev_studio_test ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ronp_dev_studio_test') \gexec

-- Base principal: el rol de migración es dueño del esquema; la aplicación solo lee y escribe filas.
\connect ronp_dev_studio
REVOKE ALL ON DATABASE ronp_dev_studio FROM PUBLIC;
GRANT CONNECT ON DATABASE ronp_dev_studio TO ronp_dev_studio_owner, ronp_dev_studio_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS devstudio AUTHORIZATION ronp_dev_studio_owner;
GRANT USAGE ON SCHEMA devstudio TO ronp_dev_studio_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ronp_dev_studio_owner IN SCHEMA devstudio
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ronp_dev_studio_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ronp_dev_studio_owner IN SCHEMA devstudio
    GRANT USAGE, SELECT ON SEQUENCES TO ronp_dev_studio_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA devstudio TO ronp_dev_studio_app;
ALTER ROLE ronp_dev_studio_owner IN DATABASE ronp_dev_studio SET search_path = devstudio;
ALTER ROLE ronp_dev_studio_app IN DATABASE ronp_dev_studio SET search_path = devstudio;

-- Base de pruebas: un solo rol, dueño de todo (las pruebas migran y limpian tablas).
\connect ronp_dev_studio_test
REVOKE ALL ON DATABASE ronp_dev_studio_test FROM PUBLIC;
GRANT CONNECT ON DATABASE ronp_dev_studio_test TO ronp_dev_studio_test;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS devstudio AUTHORIZATION ronp_dev_studio_test;
ALTER ROLE ronp_dev_studio_test IN DATABASE ronp_dev_studio_test SET search_path = devstudio;
