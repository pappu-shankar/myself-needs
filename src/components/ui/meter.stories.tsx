import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Meter } from "./meter";

const meta = {
  title: "UI/Meter",
  component: Meter,
  args: { percent: 60 },
  render: (args) => (
    <div className="w-72">
      <Meter {...args} />
    </div>
  ),
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Warning: Story = { args: { tone: "warning", percent: 85 } };
export const Over: Story = { args: { tone: "destructive", percent: 100 } };
