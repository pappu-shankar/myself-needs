import type { Metadata } from "next";
import { requireAdmin } from "@/modules/core/session/guard";
import { listInvitesForAdmin } from "@/modules/core/auth/queries";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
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
import { InviteForm } from "./invite-form";
import { RevokeButton } from "./revoke-button";

export const metadata: Metadata = { title: "Invites — Admin — Personal Life OS" };
export const dynamic = "force-dynamic";

export default async function AdminInvitesPage() {
  await requireAdmin();
  const invites = listInvitesForAdmin();

  return (
    <ListPage
      title="Invites"
      description="Invite links are single-use and expire. The link is shown once, when you create it."
    >
      <InviteForm />
      <h2 className="text-lg font-semibold">All invites</h2>
      {invites.length === 0 ? (
        <NoRecords
          title="No invites yet"
          description="Create an invite link above to bring someone in."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Note</TableHead>
              <TableHead className="hidden md:table-cell">State</TableHead>
              <TableHead className="hidden md:table-cell">Created</TableHead>
              <TableHead className="hidden md:table-cell">Expires</TableHead>
              <TableHead className="hidden md:table-cell">Used</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invites.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  {i.note ?? <span className="text-muted-foreground">No note</span>}
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground tabular-nums md:hidden">
                    <Badge variant={i.state === "pending" ? "secondary" : "outline"}>
                      {i.state}
                    </Badge>
                    Expires {formatWhen(i.expiresAt)}
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant={i.state === "pending" ? "secondary" : "outline"}>{i.state}</Badge>
                </TableCell>
                <TableCell className="hidden tabular-nums md:table-cell">
                  {formatWhen(i.createdAt)}
                </TableCell>
                <TableCell className="hidden tabular-nums md:table-cell">
                  {formatWhen(i.expiresAt)}
                </TableCell>
                <TableCell className="hidden tabular-nums md:table-cell">
                  {formatWhen(i.usedAt)}
                </TableCell>
                <TableCell>
                  {i.state === "pending" && (
                    <RevokeButton inviteId={i.id} label={i.note ?? formatWhen(i.createdAt)} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPage>
  );
}
