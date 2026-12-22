"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { revokeInviteAction } from "@/modules/core/auth/admin-actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function RevokeButton({ inviteId, label }: { inviteId: string; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={`Revoke invite ${label}`}
        onClick={() => setOpen(true)}
      >
        Revoke
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Revoke invite"
        description={`The invite link "${label}" will stop working straight away.`}
        confirmLabel="Revoke"
        onConfirm={async () => {
          const formData = new FormData();
          formData.set("inviteId", inviteId);
          const result = await revokeInviteAction({}, formData);
          if (result.error) throw new Error(result.error);
          router.refresh();
        }}
      />
    </>
  );
}
