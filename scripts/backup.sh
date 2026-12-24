#!/bin/sh
# Encrypted backup of the app's data directory.
#
#   DATA_DIR=/app/data BACKUP_DIR=/backups BACKUP_AGE_RECIPIENT=age1... scripts/backup.sh
#
# Env:
#   DATA_DIR              data directory to back up (default: data)
#   BACKUP_DIR            where archives are written (required)
#   BACKUP_AGE_RECIPIENT  age public key (age1...) the archive is encrypted to (required;
#                         set BACKUP_ALLOW_PLAINTEXT=1 to skip encryption — not recommended)
#   BACKUP_KEEP           number of newest archives to keep (default: 14)
#
# How each file is copied:
#   * plaintext SQLite files (accounts.db): `sqlite3 .backup`, a consistent snapshot even
#     while the app is writing.
#   * SQLCipher vault files (users/*/app.db, spaces/*/app.db): sqlite3 cannot open them
#     without the key, and this script must never hold keys. They are copied as the db
#     file, then its -wal and -shm. If the app is mid-write the copy can be torn; SQLite
#     recovers from the WAL on open, and the vault also has pre-migration backups. For a
#     guaranteed-consistent copy stop the app first. Trade-off: no app downtime, small risk.
#   * everything else is copied as-is.
set -eu

DATA_DIR=${DATA_DIR:-data}
BACKUP_DIR=${BACKUP_DIR:?set BACKUP_DIR}
BACKUP_KEEP=${BACKUP_KEEP:-14}
RECIPIENT=${BACKUP_AGE_RECIPIENT:-}

[ -d "$DATA_DIR" ] || { echo "backup: DATA_DIR $DATA_DIR not found" >&2; exit 1; }
# An unmounted or wrong volume shows up as an empty directory; backing that up
# "succeeds" and quietly rotates real backups away. Require the account registry.
if [ ! -s "$DATA_DIR/accounts.db" ] && [ "${BACKUP_ALLOW_EMPTY:-0}" != 1 ]; then
  echo "backup: $DATA_DIR/accounts.db is missing or empty; is the data volume mounted?" >&2
  exit 1
fi
if [ -z "$RECIPIENT" ] && [ "${BACKUP_ALLOW_PLAINTEXT:-0}" != 1 ]; then
  echo "backup: set BACKUP_AGE_RECIPIENT (age public key)" >&2
  exit 1
fi
# Post-quantum recipients (age1pq1...) need age 1.3 or newer; Alpine's stable
# age (1.1/1.2) cannot use them and would fail on every run. Say so up front.
case "$RECIPIENT" in
  age1pq1*)
    if ! printf '' | age -r "$RECIPIENT" >/dev/null 2>&1; then
      echo "backup: this age ($(age --version 2>/dev/null)) cannot encrypt to a post-quantum key." >&2
      echo "backup: generate a classic key with 'age-keygen -pq=false' and set BACKUP_AGE_RECIPIENT to it." >&2
      exit 1
    fi ;;
esac
case "$BACKUP_KEEP" in ''|*[!0-9]*) echo "backup: BACKUP_KEEP must be a number" >&2; exit 1 ;; esac

umask 077
mkdir -p "$BACKUP_DIR"
STAGE=$(mktemp -d "${TMPDIR:-/tmp}/backup.XXXXXX")
trap 'rm -rf "$STAGE"' EXIT INT TERM

is_plain_sqlite() {
  [ "$(head -c 15 "$1" 2>/dev/null)" = "SQLite format 3" ]
}

(cd "$DATA_DIR" && find . -type d) | while IFS= read -r d; do mkdir -p "$STAGE/data/$d"; done

(cd "$DATA_DIR" && find . -type f) | while IFS= read -r f; do
  src="$DATA_DIR/$f"
  dest="$STAGE/data/$f"
  case "$f" in
    *.db)
      if is_plain_sqlite "$src"; then
        if ! sqlite3 "$src" ".backup '$dest'" 2>/dev/null; then
          # e.g. a read-only mount where SQLite cannot open the WAL: fall back to a file copy
          echo "backup: warning: .backup failed for $f, copying db+wal+shm instead" >&2
          rm -f "$dest"
          cp -p "$src" "$dest"
          [ -f "$src-wal" ] && cp -p "$src-wal" "$dest-wal"
          [ -f "$src-shm" ] && cp -p "$src-shm" "$dest-shm"
          true
        fi
      else
        cp -p "$src" "$dest"
        [ -f "$src-wal" ] && cp -p "$src-wal" "$dest-wal"
        [ -f "$src-shm" ] && cp -p "$src-shm" "$dest-shm"
        true
      fi
      ;;
    *.db-wal | *.db-shm) ;; # handled together with their .db above
    *) cp -p "$src" "$dest" ;;
  esac
done

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
if [ -n "$RECIPIENT" ]; then
  OUT="$BACKUP_DIR/appdata-$STAMP.tar.gz.age"
  tar -czf - -C "$STAGE" data | age -r "$RECIPIENT" -o "$OUT.partial"
else
  OUT="$BACKUP_DIR/appdata-$STAMP.tar.gz"
  tar -czf "$OUT.partial" -C "$STAGE" data
fi
mv "$OUT.partial" "$OUT"
echo "backup: wrote $OUT ($(wc -c <"$OUT" | tr -d ' ') bytes)"

# Retention: keep the newest BACKUP_KEEP archives.
ls -1t "$BACKUP_DIR"/appdata-*.tar.gz* 2>/dev/null | awk -v keep="$BACKUP_KEEP" 'NR>keep' | while IFS= read -r old; do
  rm -f "$old"
  echo "backup: removed old $old"
done
