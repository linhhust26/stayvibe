#!/bin/bash
# Chạy MỘT LẦN khi volume PostgreSQL còn trống: tạo database + user riêng cho Keycloak,
# tách biệt hoàn toàn với database nghiệp vụ "stayvibe".
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE USER ${KEYCLOAK_DB_USERNAME} WITH PASSWORD '${KEYCLOAK_DB_PASSWORD}';
    CREATE DATABASE ${KEYCLOAK_DB_NAME} OWNER ${KEYCLOAK_DB_USERNAME};
EOSQL
