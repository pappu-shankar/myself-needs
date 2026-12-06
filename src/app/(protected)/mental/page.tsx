import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { todayIso } from "@/lib/dates";
import { getMedications, getTodaysMedications } from "@/modules/mental";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddMedication } from "./add-medication";
import { TodaysMedications } from "./todays-medications";

export const metadata: Metadata = {
  title: "Mental — Personal Life OS",
};

export default async function MentalPage() {
  await requireUser();
  const medications = getMedications();
  const today = todayIso();
  const todaysMedications = getTodaysMedications(today);

  return (
    <ListPage
      title="Mental"
      description="Mental-health medications — a starting skeleton, deepened later."
      // The empty state offers the same button, so show it once.
      actions={medications.length > 0 ? <AddMedication /> : undefined}
    >
      {medications.length === 0 ? (
        <NoRecords
          title="No medications yet"
          description="Add a medication to start tracking doses."
          action={<AddMedication />}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Today&apos;s medications</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TodaysMedications medications={todaysMedications} today={today} />
            <p className="text-sm text-muted-foreground">
              {medications.map((m) => m.name).join(", ")}
            </p>
          </CardContent>
        </Card>
      )}
    </ListPage>
  );
}
