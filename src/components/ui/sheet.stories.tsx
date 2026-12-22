import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import { Sheet, SheetContent, SheetTrigger } from "./sheet";

const meta = {
  title: "UI/Sheet",
  component: Sheet,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Right: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline">Open sheet</Button>} />
      <SheetContent title="Rent" description="Monthly, from Everyday Savings.">
        <p className="text-muted-foreground">Detail and edit views open from the right.</p>
      </SheetContent>
    </Sheet>
  ),
};

export const Bottom: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline">Open sheet</Button>} />
      <SheetContent side="bottom" title="Quick add">
        <p className="text-muted-foreground">On a phone, daily actions rise from the bottom.</p>
        <Button>Log expense</Button>
      </SheetContent>
    </Sheet>
  ),
};
