import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/modules/core/session/guard";
import {
  getHealthStats,
  getVaultStorageStats,
  listRecentSecurityEventsForAdmin,
  listUsersForAdmin,
} from "@/modules/core/auth/queries";
import { getErrorStats } from "@/modules/core/log";
import { getAppVersionLabel } from "@/modules/core/env/app-version";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { DashboardPage } from "@/components/patterns/page-templates";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatAge, formatBytes, formatDuration, formatMegabytes, formatWhen } from "./format";

export const metadata: Metadata = { title: "Admin — Personal Life OS" };
export const dynamic = "force-dynamic";

/** A figure that needs attention when it is above zero. */
function warnIfPositive(n: number) {
  return n > 0 ? <span className="text-destructive">{n}</span> : n;
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const stats = getHealthStats();
  const users = listUsersForAdmin();
  const admins = users.filter((u) => u.role === "admin").length;
  const disabled = users.filter((u) => u.status === "disabled").length;
  const locked = users.filter((u) => u.lockedUntil).length;
  const version = getAppVersionLabel();
  const errors = getErrorStats();
  const events = listRecentSecurityEventsForAdmin(25);
  const vaults = getVaultStorageStats();
  const totalBytes = vaults.reduce((sum, v) => sum + v.sizeBytes, 0);

  return (
    <DashboardPage
      title="Admin overview"
      stats={
        <>
          <StatTile
            label="Accounts"
            value={stats.accounts}
            hint={`${stats.activeAccounts} active`}
          />
          <StatTile label="Admins" value={admins} hint={`${stats.accounts - admins} members`} />
          <StatTile label="Disabled" value={disabled} />
          <StatTile label="Locked out" value={warnIfPositive(locked)} />
        </>
      }
    >
      <section aria-labelledby="live-h" className="flex flex-col gap-3">
        <h2 id="live-h" className="text-lg font-semibold">
          Live activity
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Online now" value={stats.onlineUsers} />
          <StatTile label="Live sessions" value={stats.liveSessions} />
          <StatTile label="Open vaults" value={stats.openVaults} />
          <StatTile
            label="KDF queue"
            value={`${stats.kdf.running} / ${stats.kdf.queued}`}
            hint="Running / queued key derivations"
          />
          <StatTile label="Failed logins (24h)" value={stats.failedLogins24h} />
          <StatTile label="Throttles (24h)" value={warnIfPositive(stats.throttled24h)} />
        </div>
      </section>
      <section aria-labelledby="server-h" className="flex flex-col gap-3">
        <h2 id="server-h" className="text-lg font-semibold">
          Server
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Memory (RSS)" value={formatMegabytes(stats.memoryRssBytes)} />
          <StatTile label="Uptime" value={formatDuration(stats.uptimeSeconds)} />
          <StatTile label="App version" value={version} />
          <StatTile
            label="Errors since start"
            value={warnIfPositive(errors.count)}
            hint={errors.lastAt ? `Last ${formatWhen(Date.parse(errors.lastAt))}` : "None logged"}
          />
          <StatTile
            label="Vault storage"
            value={formatBytes(totalBytes)}
            hint={`${vaults.length} vaults`}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          For uptime monitoring, point a checker at{" "}
          <Link href="/healthz" className="underline underline-offset-4">
            /healthz
          </Link>
          . It is public and returns only <code>ok</code>, the version and an error count. Error
          details stay in <code>logs/errors.log</code> in the data directory.
        </p>
      </section>
      <section aria-labelledby="security-h" className="flex flex-col gap-3 lg:col-span-2">
        <h2 id="security-h" className="text-lg font-semibold">
          Recent security events
        </h2>
        <p className="text-sm text-muted-foreground">
          Failed and locked-out sign-ins, invite activity and new-device sign-ins to admin accounts.
          Networks are IP prefixes only.
        </p>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Event</TableHead>
                <TableHead className="hidden md:table-cell">Account</TableHead>
                <TableHead className="hidden md:table-cell">Network</TableHead>
                <TableHead className="hidden md:table-cell">Device</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="tabular-nums">{formatWhen(e.at)}</TableCell>
                  <TableCell>
                    {e.label}
                    {e.reason === "unknown-user" && (
                      <span className="text-muted-foreground"> (unknown username)</span>
                    )}
                    <div className="mt-1 text-xs text-muted-foreground md:hidden">
                      {[e.username, e.network, e.device].filter(Boolean).join(" · ") || "—"}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {e.username ?? <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {e.network ?? "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{e.device ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <section aria-labelledby="storage-h" className="flex flex-col gap-3 lg:col-span-2">
        <h2 id="storage-h" className="text-lg font-semibold">
          Storage &amp; migrations
        </h2>
        <p className="text-sm text-muted-foreground">
          Size on disk includes automatic pre-migration backups. A vault&apos;s schema version can
          only be read while it&apos;s open (its owner is signed in) — it&apos;s never opened for
          this page.
        </p>
        {vaults.length === 0 ? (
          <p className="text-sm text-muted-foreground">No vaults yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vault</TableHead>
                <TableHead>Size</TableHead>
                <TableHead className="hidden md:table-cell">Migrations</TableHead>
                <TableHead className="hidden md:table-cell">Newest backup</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vaults.map((v) => (
                <TableRow key={`${v.kind}:${v.id}`}>
                  <TableCell>
                    {v.kind === "user"
                      ? (v.owner ?? `Unknown user ${v.id.slice(0, 8)}`)
                      : `Space ${v.id.slice(0, 8)}`}
                    <div className="mt-1 text-xs text-muted-foreground md:hidden">
                      Migrations{" "}
                      {v.migrationsApplied === null
                        ? "closed"
                        : `${v.migrationsApplied} / ${v.migrationsLatest}`}{" "}
                      · Backup {formatAge(v.newestBackupAt)}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">{formatBytes(v.sizeBytes)}</TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {v.migrationsApplied === null ? (
                      <Badge variant="outline">closed</Badge>
                    ) : (
                      <span
                        className={
                          v.migrationsApplied < v.migrationsLatest ? "text-destructive" : undefined
                        }
                      >
                        {v.migrationsApplied} / {v.migrationsLatest}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    {formatAge(v.newestBackupAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </DashboardPage>
  );
}
