import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Alert } from "./alert";
import { Button } from "./button";
import { Choice, ChoiceGroup } from "./checkbox";
import { FormField } from "./form-field";
import { GainLoss } from "./gain-loss";
import { NativeSelect } from "./native-select";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { SegmentedControl } from "./segmented-control";
import { Sheet, SheetContent, SheetTrigger } from "./sheet";
import { Spinner } from "./spinner";
import { StatTile } from "./stat-tile";
import { Switch } from "./switch";
import { Textarea } from "./textarea";

const meta = { title: "UI/Controls", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Fields: Story = {
  render: () => (
    <div className="flex max-w-form flex-col gap-4">
      <FormField label="Kind" htmlFor="kind" required>
        <NativeSelect>
          <option>Savings</option>
          <option>Checking</option>
        </NativeSelect>
      </FormField>
      <FormField label="Notes" htmlFor="notes" hint="Optional">
        <Textarea />
      </FormField>
      <ChoiceGroup legend="Options">
        <Choice label="Include in net worth" />
        <Choice type="radio" name="r" label="Monthly" description="On the first" />
      </ChoiceGroup>
      <Switch aria-label="Reminders" />
    </div>
  ),
};

export const Feedback: Story = {
  render: () => (
    <div className="flex max-w-form flex-col gap-3">
      <Alert variant="info">Prices are from yesterday.</Alert>
      <Alert variant="success">Saved.</Alert>
      <Alert variant="warning">Two rates are out of date.</Alert>
      <Alert variant="error">Name is required.</Alert>
      <Button loading>Saving</Button>
      <Spinner label="Loading" />
      <StatTile label="Net worth" value="₹12,40,000" hint="As of today" />
      <p className="flex gap-4">
        <GainLoss value={1200}>₹1,200</GainLoss>
        <GainLoss value={-800}>₹800</GainLoss>
        <GainLoss value={0}>₹0</GainLoss>
      </p>
    </div>
  ),
};

export const Overlays: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <SegmentedControl
        label="Range"
        value="30"
        options={[
          { value: "30", label: "30 days", href: "#30" },
          { value: "90", label: "90 days", href: "#90" },
        ]}
      />
      <Popover>
        <PopoverTrigger render={<Button variant="outline">Popover</Button>} />
        <PopoverContent>Closes on Escape or an outside click.</PopoverContent>
      </Popover>
      <Sheet>
        <SheetTrigger render={<Button variant="outline">Sheet</Button>} />
        <SheetContent title="Details">Panel content.</SheetContent>
      </Sheet>
    </div>
  ),
};
