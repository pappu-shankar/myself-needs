import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { ListPage } from "@/components/patterns/page-templates";
import { NavCard } from "@/components/ui/nav-card";

export const metadata: Metadata = {
  title: "House calculators — Personal Life OS",
};

/** Standalone and stateless: no database reads or writes. See docs/prd/house.md. */
export default async function HouseCalculatorsPage() {
  await requireUser();
  return (
    <ListPage title="House calculators">
      <div className="flex flex-col gap-2">
        <NavCard
          href="/house/calculators/area"
          title="Land area converter"
          description="Acre, cent, guntha, ground, sq yard, sq metre, hectare and more."
        />
        <NavCard
          href="/house/calculators/tiles"
          title="Tile calculator"
          description="Tiles, boxes and cost for a room, with wastage."
        />
        <NavCard
          href="/house/calculators/paint"
          title="Paint calculator"
          description="Litres and tins for walls, less doors and windows."
        />
        <NavCard
          href="/house/calculators/concrete"
          title="Concrete calculator"
          description="Volume, cement bags, sand and aggregate for a slab."
        />
      </div>
    </ListPage>
  );
}
