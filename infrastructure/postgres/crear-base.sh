#!/usr/bin/env bash
# RONP Dev Studio · crea (o repara) los roles y bases de PostgreSQL del portafolio.
#
# Uso (desde tu usuario, en el Folio):   sudo bash infrastructure/postgres/crear-base.sh
#
# Qué hace, y nada más:
#   1. Genera contraseñas aleatorias (o reutiliza las de ~/.config/ronp-dev-studio/db.env).
#   2. Crea los roles ronp_dev_studio_owner (migraciones), ronp_dev_studio_app (solo filas) y
#      ronp_dev_studio_test, y las bases ronp_dev_studio y ronp_dev_studio_test, con el esquema devstudio.
#   3. Escribe ~/.config/ronp-dev-studio/db.env (permisos 600, dueño tu usuario).
#   4. Prueba la conexión de cada rol por 127.0.0.1.
# No modifica pg_hba.conf, postgresql.conf ni otras bases, y no reinicia PostgreSQL.
set -euo pipefail

[[ ${EUID} -eq 0 ]] || { echo "Ejecuta con sudo: sudo bash $0" >&2; exit 1; }
TARGET_USER=${SUDO_USER:-}
[[ -n ${TARGET_USER} && ${TARGET_USER} != root ]] || { echo "Ejecútalo con sudo desde tu usuario (no como root)." >&2; exit 1; }

HERE=$(dirname "$(readlink -f "$0")")
SQL="${HERE}/crear-roles-y-bases.sql"
HOME_DIR=$(getent passwd "${TARGET_USER}" | cut -d: -f6)
ENV_DIR="${HOME_DIR}/.config/ronp-dev-studio"
ENV_FILE="${ENV_DIR}/db.env"
PORT=${PGPORT_DEVSTUDIO:-5432}

# Lee un valor del archivo de entorno SIN ejecutarlo (el archivo es del usuario; no se hace source como root).
read_secret() {
  local value
  value=$(grep -E "^$1=" "${ENV_FILE}" 2>/dev/null | head -n 1 | cut -d= -f2- || true)
  [[ ${value} =~ ^[A-Za-z0-9]{24,64}$ ]] && printf '%s' "${value}"
}
new_secret() { head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40; }

OWNER_PW=$(read_secret DEVSTUDIO_DB_MIGRATION_PASSWORD || true); OWNER_PW=${OWNER_PW:-$(new_secret)}
APP_PW=$(read_secret DEVSTUDIO_DB_PASSWORD || true);              APP_PW=${APP_PW:-$(new_secret)}
TEST_PW=$(read_secret DEVSTUDIO_TEST_DB_PASSWORD || true);        TEST_PW=${TEST_PW:-$(new_secret)}

echo "→ Creando roles y bases (puerto ${PORT})…"
# Las contraseñas viajan por la entrada estándar, no como argumentos visibles en `ps`.
{
  printf "\\set owner_password '%s'\n\\set app_password '%s'\n\\set test_password '%s'\n" "${OWNER_PW}" "${APP_PW}" "${TEST_PW}"
  cat "${SQL}"
} | sudo -u postgres psql -X -q -p "${PORT}" -d postgres

echo "→ Escribiendo ${ENV_FILE} (600)…"
install -d -m 700 -o "${TARGET_USER}" -g "$(id -gn "${TARGET_USER}")" "${ENV_DIR}"
umask 077
cat > "${ENV_FILE}.tmp" <<ENV
# RONP Dev Studio · conexión a PostgreSQL. Generado por infrastructure/postgres/crear-base.sh.
# No subir a Git ni compartir. Para rotar las contraseñas: borra este archivo y vuelve a ejecutar el script.
DEVSTUDIO_DB_URL=jdbc:postgresql://127.0.0.1:${PORT}/ronp_dev_studio?currentSchema=devstudio
DEVSTUDIO_DB_USER=ronp_dev_studio_app
DEVSTUDIO_DB_PASSWORD=${APP_PW}
DEVSTUDIO_DB_MIGRATION_USER=ronp_dev_studio_owner
DEVSTUDIO_DB_MIGRATION_PASSWORD=${OWNER_PW}
DEVSTUDIO_TEST_DB_URL=jdbc:postgresql://127.0.0.1:${PORT}/ronp_dev_studio_test?currentSchema=devstudio
DEVSTUDIO_TEST_DB_USER=ronp_dev_studio_test
DEVSTUDIO_TEST_DB_PASSWORD=${TEST_PW}
ENV
chown "${TARGET_USER}:$(id -gn "${TARGET_USER}")" "${ENV_FILE}.tmp"
mv "${ENV_FILE}.tmp" "${ENV_FILE}"

echo "→ Probando conexiones por 127.0.0.1…"
for pair in "ronp_dev_studio_app:${APP_PW}:ronp_dev_studio" "ronp_dev_studio_owner:${OWNER_PW}:ronp_dev_studio" \
            "ronp_dev_studio_test:${TEST_PW}:ronp_dev_studio_test"; do
  IFS=: read -r role pw db <<<"${pair}"
  if PGPASSWORD="${pw}" psql -X -q -h 127.0.0.1 -p "${PORT}" -U "${role}" -d "${db}" -Atc 'select 1' >/dev/null; then
    echo "   ${role} → ${db}: OK"
  else
    echo "   ${role} → ${db}: FALLA (revisa pg_hba.conf para 127.0.0.1)" >&2; exit 2
  fi
done
echo "→ Reglas de pg_hba que aplican a 127.0.0.1 (solo lectura):"
sudo -u postgres psql -X -q -p "${PORT}" -Atc \
  "select line_number, type, database, user_name, address, auth_method from pg_hba_file_rules where type in ('host','hostssl') order by line_number" \
  | sed 's/^/   /'
echo "Listo. Avísale a Claude para continuar (no compartas el contenido de db.env)."
