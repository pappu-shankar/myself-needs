#!/bin/sh
# Verifies a backup can be restored: decrypts it into a temp dir and checks the contents.
# Never touches the live data directory.
#
#   BACKUP_AGE_IDENTITY=/path/to/key.txt scripts/restore-test.sh [archive]
#
# With no archive argument the newest one in BACKUP_DIR is used.
# Env: BACKUP_DIR (default: backups), BACKUP_AGE_IDENTITY (age secret key file, for .age archives)
# Exit status is non-zero if anything is wrong.
set -eu

BACKUP_DIR=${BACKUP_DIR:-backups}
ARCHIVE=${1:-}
if [ -z "$ARCHIVE" ]; then
  ARCHIVE=$(ls -1t "$BACKUP_DIR"/appdata-*.tar.gz* 2>/dev/null | head -n 1 || true)
fi
[ -n "$ARCHIVE" ] && [ -f "$ARCHIVE" ] || { echo "restore-test: no archive found" >&2; exit 1; }

umask 077
TMP=$(mktemp -d "${TMPDIR:-/tmp}/restore-test.XXXXXX")
trap 'rm -rf "$TMP"' EXIT INT TERM

echo "archive: $ARCHIVE"
case "$ARCHIVE" in
  *.age)
    : "${BACKUP_AGE_IDENTITY:?set BACKUP_AGE_IDENTITY to the age secret key file}"
    age -d -i "$BACKUP_AGE_IDENTITY" "$ARCHIVE" | tar -xzf - -C "$TMP" ;;
  *) tar -xzf "$ARCHIVE" -C "$TMP" ;;
esac

D="$TMP/data"
problems=0
fail() { echo "FAIL: $1"; problems=$((problems + 1)); }
ok() { echo "ok:   $1"; }

[ -d "$D" ] || { echo "FAIL: archive has no data/ directory"; exit 1; }

if [ -s "$D/accounts.db" ]; then ok "accounts.db present"; else fail "accounts.db missing or empty"; fi
if [ -d "$D/users" ]; then ok "users/ present"; else fail "users/ missing"; fi
if [ -f "$D/session-secret.bin" ]; then
  if [ -s "$D/session-secret.bin" ]; then ok "session-secret.bin present"; else fail "session-secret.bin empty"; fi
else
  echo "note: session-secret.bin absent (users would just sign in again)"
fi

count=0
for db in $(find "$D" -name '*.db' | sort); do
  count=$((count + 1))
  rel=${db#"$D"/}
  if [ ! -s "$db" ]; then fail "$rel is empty"; continue; fi
  case "$rel" in
    accounts.db)
      if [ "$(head -c 15 "$db")" = "SQLite format 3" ]; then
        if [ "$(sqlite3 "$db" 'PRAGMA integrity_check;' 2>&1)" = "ok" ]; then ok "$rel header + integrity_check"; else fail "$rel integrity_check failed"; fi
      else fail "$rel does not start with the SQLite header"; fi ;;
    *) ok "$rel non-empty ($(wc -c <"$db" | tr -d ' ') bytes, encrypted vault: contents not inspected)" ;;
  esac
done
echo "checked $count database file(s)"

if [ "$problems" -gt 0 ]; then echo "RESULT: $problems problem(s)"; exit 1; fi
echo "RESULT: restore test passed"
