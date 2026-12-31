#!/usr/bin/env bash
# RONP Dev Studio · activa las cuentas en el Folio en UNA sola ejecución con sudo.
#
# Uso (desde tu usuario, en el Folio):   sudo bash infrastructure/folio/activar-cuentas.sh
#
# Pasos, y nada más:
#   1. Base de datos real: ejecuta infrastructure/postgres/crear-base.sh (roles, bases y db.env).
#   2. Nginx del sitio interno (puerto 8218): deja pasar las cookies a la API (sesión + XSRF).
#      Respaldo previo en /root, prueba con `nginx -t` y recarga suave; si la prueba falla,
#      restaura el respaldo y no recarga.
#   3. Correo: crea ~/.config/ronp-dev-studio/smtp.env (600) como plantilla, si no existe.
#      La completas tú después con un editor; la contraseña nunca pasa por el chat.
# No reinicia PostgreSQL, no toca otros sitios de Nginx ni otros servicios.
set -euo pipefail

[[ ${EUID} -eq 0 ]] || { echo "Ejecuta con sudo: sudo bash $0" >&2; exit 1; }
TARGET_USER=${SUDO_USER:-}
[[ -n ${TARGET_USER} && ${TARGET_USER} != root ]] || { echo "Ejecútalo con sudo desde tu usuario (no como root)." >&2; exit 1; }
HERE=$(dirname "$(readlink -f "$0")")
REPO=$(readlink -f "${HERE}/../..")
HOME_DIR=$(getent passwd "${TARGET_USER}" | cut -d: -f6)
GROUP=$(id -gn "${TARGET_USER}")
ENV_DIR="${HOME_DIR}/.config/ronp-dev-studio"
SNIPPET=/etc/nginx/snippets/ronp-dev-studio-interno.conf
STAMP=$(date +%Y%m%d-%H%M%S)

echo "══ 1/3 · Base de datos PostgreSQL"
bash "${REPO}/infrastructure/postgres/crear-base.sh"

echo "══ 2/3 · Nginx del sitio interno (8218): cookies hacia la API"
[[ -f ${SNIPPET} ]] || { echo "No existe ${SNIPPET}" >&2; exit 3; }
if grep -q 'proxy_set_header Cookie \$http_cookie;' "${SNIPPET}"; then
  echo "   Ya estaba aplicado; no se cambia nada."
else
  cp -p "${SNIPPET}" "/root/ronp-dev-studio-interno.conf.${STAMP}.bak"
  echo "   Respaldo: /root/ronp-dev-studio-interno.conf.${STAMP}.bak"
  sed -i 's|proxy_set_header Cookie "";.*|proxy_set_header Cookie $http_cookie;   # cuentas: sesión + XSRF|' "${SNIPPET}"
  if nginx -t 2>/dev/null; then
    systemctl reload nginx
    echo "   nginx -t OK · recarga suave hecha."
  else
    cp -p "/root/ronp-dev-studio-interno.conf.${STAMP}.bak" "${SNIPPET}"
    echo "   nginx -t FALLÓ: se restauró el respaldo y NO se recargó. Avísale a Claude." >&2
    nginx -t || true
    exit 4
  fi
fi

echo "══ 3/3 · Plantilla de correo (SMTP)"
SMTP="${ENV_DIR}/smtp.env"
if [[ -f ${SMTP} ]]; then
  echo "   ${SMTP} ya existe; no se toca."
else
  umask 077
  cat > "${SMTP}" <<'ENV'
# RONP Dev Studio · correo saliente (SMTP). No subir a Git ni compartir.
# Gmail: activa la verificación en 2 pasos y crea una «contraseña de aplicación»
# (Cuenta de Google › Seguridad › Contraseñas de aplicaciones). Pégala abajo SIN espacios.
SPRING_MAIL_HOST=smtp.gmail.com
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=tu-correo@gmail.com
SPRING_MAIL_PASSWORD=
SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true
SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true
SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_REQUIRED=true
# Remitente visible (con Gmail debe ser la misma cuenta del usuario de arriba).
DEVSTUDIO_MAIL_FROM=RONP Dev Studio <tu-correo@gmail.com>
ENV
  chown "${TARGET_USER}:${GROUP}" "${SMTP}"
  echo "   Creada ${SMTP} (600). Complétala con: nano ${SMTP}"
fi

echo
echo "Listo. Siguiente: completa smtp.env y avísale a Claude (no compartas db.env ni smtp.env)."
