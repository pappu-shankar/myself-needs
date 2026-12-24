"use client";

import { Star } from "lucide-react";
import { setExerciseFavoriteAction } from "@/modules/health/actions/gym/exercises";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useOptimisticAction } from "@/lib/use-optimistic-action";

export function FavoriteButton({
  id,
  name,
  favorite,
  size = "icon-sm",
}: {
  id: number;
  name: string;
  favorite: boolean;
  size?: "icon-sm" | "icon";
}) {
  // A refusal or a lost connection puts the star back and says why.
  const { state: isFavorite, perform } = useOptimisticAction(
    favorite,
    (_current, next: boolean) => next,
    (next) => setExerciseFavoriteAction({ id, favorite: next }),
  );

  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      aria-pressed={isFavorite}
      aria-label={`Favorite ${name}`}
      onClick={() => perform(!isFavorite)}
    >
      <Star
        aria-hidden="true"
        className={cn(isFavorite ? "fill-current text-warning" : "text-muted-foreground")}
      />
    </Button>
  );
}
