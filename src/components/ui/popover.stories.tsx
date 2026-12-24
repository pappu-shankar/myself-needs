import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import { FormField } from "./form-field";
import { NativeSelect } from "./native-select";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";

const meta = {
  title: "UI/Popover",
  component: Popover,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithField: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="outline">Filter</Button>} />
      <PopoverContent>
        <PopoverTitle>Filter</PopoverTitle>
        <FormField label="Month" htmlFor="popover-month">
          <NativeSelect>
            <option>December 2026</option>
            <option>November 2026</option>
          </NativeSelect>
        </FormField>
      </PopoverContent>
    </Popover>
  ),
};
