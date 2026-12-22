"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeMemberAction, setMemberRoleAction } from "@/modules/core/spaces/actions";
import type { SpaceRole } from "@/modules/core/auth/spaces-store";
import type { ActionState } from "@/modules/core/action/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ROLE_LABELS } from "../space-labels";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

export interface MemberRow {
  userId: string;
  username: string;
  displayName: string | null;
  role: SpaceRole;
  addedAt: string;
  isMe: boolean;
}

const ROLES: SpaceRole[] = ["owner", "editor", "viewer"];
const initialState: ActionState = {};

function RoleForm({ spaceId, member }: { spaceId: string; member: MemberRow }) {
  const [state, formAction, isPending] = useSafeActionState(setMemberRoleAction, initialState);
  const selectId = `role-${member.userId}`;
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="userId" value={member.userId} />
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          Role for {member.displayName ?? member.username}
        </label>
        <NativeSelect id={selectId} name="role" defaultValue={member.role}>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" size="sm" variant="outline" disabled={isPending}>
          {isPending ? "Saving…" : "Change role"}
        </Button>
      </div>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="text-xs">
          Role updated.
        </p>
      )}
    </form>
  );
}

function RemoveMemberButton({
  spaceId,
  spaceName,
  member,
}: {
  spaceId: string;
  spaceName: string;
  member: MemberRow;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const name = member.displayName ?? member.username;

  return (
    <>
      <Button size="sm" variant="destructive" onClick={() => setOpen(true)}>
        Remove<span className="sr-only"> {name}</span>
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${name} from ${spaceName}?`}
        description="They lose access straight away. The space is then re-keyed: a new encryption key is made and sealed for the remaining members only, so a copy of the old key won't open it any more. Records they added stay in the space."
        confirmLabel="Remove"
        onConfirm={async () => {
          const formData = new FormData();
          formData.set("spaceId", spaceId);
          formData.set("userId", member.userId);
          const result = await removeMemberAction({}, formData);
          if (result.error) throw new Error(result.error);
          router.refresh();
        }}
      />
    </>
  );
}

export function MemberList({
  spaceId,
  spaceName,
  members,
  canManage,
}: {
  spaceId: string;
  spaceName: string;
  members: MemberRow[];
  canManage: boolean;
}) {
  return (
    <ul className="divide-y">
      {members.map((member) => (
        <li
          key={member.userId}
          className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              <span className="wrap-break-word">{member.displayName ?? member.username}</span>
              {member.isMe && <Badge variant="secondary">You</Badge>}
              {(!canManage || member.isMe) && (
                <Badge variant="outline">{ROLE_LABELS[member.role]}</Badge>
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              @{member.username} · added {member.addedAt}
            </p>
          </div>
          {canManage && !member.isMe && (
            <div className="flex flex-wrap items-start gap-2">
              <RoleForm spaceId={spaceId} member={member} />
              <RemoveMemberButton spaceId={spaceId} spaceName={spaceName} member={member} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
