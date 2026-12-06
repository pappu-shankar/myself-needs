import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireUser } from "@/modules/core/session/guard";
import { listBodyParts, listEquipmentOptions, listExercises } from "@/modules/health";
import { primaryMuscleOf } from "@/modules/health/contracts";
import { MUSCLES, MUSCLE_LABELS } from "@/modules/health/contracts";
import { Choice } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { NoRecords } from "@/components/patterns/list-empty";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { ListPage } from "@/components/patterns/page-templates";
import { ExerciseFormDialog } from "./exercise-form-dialog";
import { FavoriteButton } from "./favorite-button";
import {
  LIBRARY_PAGE_SIZE,
  capitalize,
  libraryHref,
  pageRange,
  parseLibraryParams,
} from "./library-params";
import { Pager } from "./pager";
import { NativeSelect } from "@/components/ui/native-select";

export const metadata: Metadata = { title: "Exercise library — Gym — Personal Life OS" };

export default async function ExerciseLibraryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const filters = parseLibraryParams(await searchParams);

  const { rows, total } = listExercises({
    query: filters.q,
    bodyPart: filters.bodyPart || undefined,
    equipment: filters.equipment || undefined,
    muscle: filters.muscle ?? undefined,
    favoritesOnly: filters.favorites,
    ownedEquipmentOnly: filters.owned,
    includeArchived: filters.archived,
    limit: LIBRARY_PAGE_SIZE,
    offset: (filters.page - 1) * LIBRARY_PAGE_SIZE,
  });
  const bodyParts = listBodyParts();
  const allEquipment = listEquipmentOptions();
  const equipmentOptions = filters.bodyPart
    ? listEquipmentOptions({ bodyPart: filters.bodyPart })
    : allEquipment;
  if (filters.equipment && !equipmentOptions.some((o) => o.equipment === filters.equipment)) {
    equipmentOptions.push({ equipment: filters.equipment, count: 0 });
  }

  const { from, to, pages } = pageRange(filters.page, LIBRARY_PAGE_SIZE, total);
  const filtered = Boolean(
    filters.q ||
    filters.bodyPart ||
    filters.equipment ||
    filters.muscle ||
    filters.favorites ||
    filters.owned ||
    filters.archived,
  );

  return (
    <ListPage
      title="Exercise library"
      description="Search the built-in exercises, or add your own."
      actions={<ExerciseFormDialog equipmentOptions={allEquipment.map((o) => o.equipment)} />}
    >
      <form
        method="get"
        action="/health/gym/library"
        role="search"
        aria-label="Filter exercises"
        className="grid gap-4"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Search" htmlFor="lib-q" className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              name="q"
              defaultValue={filters.q}
              maxLength={100}
              placeholder="e.g. dumbbell bench"
            />
          </FormField>
          <FormField label="Body part" htmlFor="lib-bodyPart">
            <NativeSelect name="bodyPart" defaultValue={filters.bodyPart}>
              <option value="">All body parts</option>
              {bodyParts.map((b) => (
                <option key={b.bodyPart} value={b.bodyPart}>
                  {capitalize(b.bodyPart)} ({b.count})
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Equipment"
            htmlFor="lib-equipment"
            hint={filters.bodyPart ? "Narrowed to the chosen body part" : undefined}
          >
            <NativeSelect name="equipment" defaultValue={filters.equipment}>
              <option value="">Any equipment</option>
              {equipmentOptions.map((o) => (
                <option key={o.equipment} value={o.equipment}>
                  {capitalize(o.equipment)}
                  {o.count > 0 ? ` (${o.count})` : ""}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Primary muscle" htmlFor="lib-muscle">
            <NativeSelect name="muscle" defaultValue={filters.muscle ?? ""}>
              <option value="">Any muscle</option>
              {MUSCLES.map((m) => (
                <option key={m} value={m}>
                  {MUSCLE_LABELS[m]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
        <fieldset className="flex flex-wrap gap-x-6 gap-y-0 text-sm">
          <legend className="sr-only">Show only</legend>
          <Choice
            name="favorites"
            value="1"
            defaultChecked={filters.favorites}
            label="Favorites only"
          />
          <Choice name="owned" value="1" defaultChecked={filters.owned} label="Equipment I own" />
          <Choice
            name="archived"
            value="1"
            defaultChecked={filters.archived}
            label="Show archived custom exercises"
          />
        </fieldset>
        <div className="flex gap-2">
          <Button variant="outline" type="submit">
            <Search aria-hidden="true" />
            Apply filters
          </Button>
          {filtered && (
            <Link href="/health/gym/library" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          )}
        </div>
      </form>

      <p role="status" className="text-sm text-muted-foreground tabular-nums">
        {total} {total === 1 ? "exercise" : "exercises"}
        {filtered ? " match" : ""}
      </p>

      {rows.length === 0 ? (
        <NoRecords
          title="No exercises found"
          description="Try fewer filters or a different search, or add your own exercise."
        />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {rows.map((exercise) => {
            const muscle = primaryMuscleOf(exercise);
            const primary = muscle ? MUSCLE_LABELS[muscle] : capitalize(exercise.target);
            return (
              <li key={exercise.id} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/health/gym/library/${exercise.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {capitalize(exercise.name)}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {capitalize(exercise.bodyPart)} · {capitalize(exercise.equipment)} · {primary}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1 empty:hidden">
                    {exercise.isCustom && <Badge variant="secondary">Custom</Badge>}
                    {exercise.isBodyweight && <Badge variant="outline">Bodyweight</Badge>}
                    {exercise.defaultMode === "time" && <Badge variant="outline">Timed</Badge>}
                    {exercise.defaultMode === "cardio" && <Badge variant="outline">Cardio</Badge>}
                    {exercise.archivedAt && <Badge variant="destructive">Archived</Badge>}
                  </div>
                </div>
                <FavoriteButton
                  id={exercise.id}
                  name={exercise.name}
                  favorite={exercise.isFavorite}
                />
              </li>
            );
          })}
        </ul>
      )}

      <div>
        <Pager
          label="Exercise pages"
          from={from}
          to={to}
          total={total}
          prevHref={
            filters.page > 1
              ? libraryHref(filters, { page: Math.min(filters.page - 1, pages) })
              : null
          }
          nextHref={filters.page < pages ? libraryHref(filters, { page: filters.page + 1 }) : null}
        />
      </div>
    </ListPage>
  );
}
