import type { Metadata } from "next";
import { requireAdmin } from "@/modules/core/session/guard";
import { listUsersForAdmin } from "@/modules/core/auth/queries";
import { ListPage } from "@/components/patterns/page-templates";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatWhen } from "../format";
import { UserActions } from "./user-actions";

export const metadata: Metadata = { title: "Users — Admin — Personal Life OS" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const scope = await requireAdmin();
  const users = listUsersForAdmin();

  return (
    <ListPage
      title="Users"
      description="Admins can manage accounts but cannot see or open any user's data — each vault is encrypted with that user's own password."
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead className="hidden md:table-cell">Role</TableHead>
            <TableHead className="hidden md:table-cell">Status</TableHead>
            <TableHead className="hidden md:table-cell">Created</TableHead>
            <TableHead className="hidden md:table-cell">Last login</TableHead>
            <TableHead className="hidden md:table-cell">Presence</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <div className="font-medium">{u.displayName ?? u.username}</div>
                {u.displayName && <div className="text-xs text-muted-foreground">{u.username}</div>}
                {u.id === scope.userId && <div className="text-xs text-muted-foreground">You</div>}
                <div className="mt-1 flex flex-wrap items-center gap-1 md:hidden">
                  <Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge>
                  <Badge variant={u.status === "active" ? "outline" : "destructive"}>
                    {u.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {u.online ? "Online" : "Offline"}
                  </span>
                  {u.lockedUntil && (
                    <span className="text-xs text-destructive tabular-nums">
                      Locked until {formatWhen(u.lockedUntil)}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={u.status === "active" ? "outline" : "destructive"}>
                  {u.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">
                {formatWhen(u.createdAt)}
              </TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">
                {formatWhen(u.lastLoginAt)}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="flex flex-col items-start gap-1">
                  {u.online ? (
                    <Badge variant="secondary">
                      Online · {u.liveSessions} {u.liveSessions === 1 ? "session" : "sessions"}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Offline</span>
                  )}
                  {u.lockedUntil && (
                    <span className="text-xs text-destructive tabular-nums">
                      Locked until {formatWhen(u.lockedUntil)}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <UserActions
                  userId={u.id}
                  username={u.username}
                  role={u.role}
                  status={u.status}
                  isSelf={u.id === scope.userId}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ListPage>
  );
}
