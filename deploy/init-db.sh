#!/bin/bash
# Runs once, the first time the Postgres volume is created.
# The default database (olympiad_identity) comes from POSTGRES_DB.
set -e
for db in olympiad_course student_db; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
    -c "CREATE DATABASE $db OWNER $POSTGRES_USER"
done
