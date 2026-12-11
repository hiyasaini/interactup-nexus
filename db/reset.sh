#!/bin/sh
# Recreates the local test database and applies all migrations.
set -e
D=$(cd "$(dirname "$0")/../.." && pwd)
su postgres -c "psql -q -c 'drop database if exists nexus_test' -c 'create database nexus_test'" >/dev/null
su postgres -c "psql -q -v ON_ERROR_STOP=1 -d nexus_test -f $D/tests/db/supabase_stub.sql $(for f in $D/supabase/migrations/*.sql; do printf -- '-f %s ' "$f"; done) -f $D/tests/db/grants.sql" 2>&1 | grep -v NOTICE || true
