"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  MoreHorizontalIcon,
  ShieldIcon,
  ShieldOffIcon,
  Trash2Icon,
  UserCheckIcon,
  UserXIcon,
} from "lucide-react";
import {
  deleteUserAction,
  setUserRoleAction,
  setUserStatusAction,
} from "@/modules/core/auth/admin-actions";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initial: ActionState = {};

interface Props {
  userId: string;
  username: string;
  role: "admin" | "member";
  status: "active" | "disabled";
  isSelf: boolean;
}

/** Enable/disable, promote/demote and delete for one account, in one menu. */
export function UserActions({ userId, username, role, status, isSelf }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const nextStatus = status === "active" ? "disabled" : "active";
  const nextRole = role === "admin" ? "member" : "admin";

  function run(action: typeof setUserStatusAction, field: string, value: string) {
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("userId", userId);
      formData.set(field, value);
      const result = await action({}, formData);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" disabled={pending} />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Actions for {username}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={isSelf && status === "active"}
            onClick={() => run(setUserStatusAction, "status", nextStatus)}
          >
            {status === "active" ? <UserXIcon /> : <UserCheckIcon />}
            {status === "active" ? "Disable" : "Enable"}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={isSelf && role === "admin"}
            onClick={() => run(setUserRoleAction, "role", nextRole)}
          >
            {role === "admin" ? <ShieldOffIcon /> : <ShieldIcon />}
            {role === "admin" ? "Demote" : "Promote"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={isSelf}
            onClick={() => setDeleting(true)}
          >
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <DeleteUserDialog
        userId={userId}
        username={username}
        open={deleting}
        onOpenChange={setDeleting}
      />
    </div>
  );
}

function DeleteUserDialog({
  userId,
  username,
  open,
  onOpenChange,
}: {
  userId: string;
  username: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, formAction, pending] = useSafeActionState(deleteUserAction, initial);
  const [typed, setTyped] = useState("");
  useActionSuccess(state, () => onOpenChange(false));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setTyped("");
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {username}?</DialogTitle>
          <DialogDescription>
            This permanently erases the account, its encrypted vault and its files, and signs them
            out everywhere. It cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="userId" value={userId} />
          <FormField
            label={`Type "${username}" to confirm`}
            htmlFor={`confirm-${userId}`}
            error={state.fieldErrors?.confirmUsername?.[0]}
          >
            <Input
              name="confirmUsername"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </FormField>
          {state.error && !state.fieldErrors && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={pending || typed !== username}>
              {pending ? "Deleting…" : "Delete account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
