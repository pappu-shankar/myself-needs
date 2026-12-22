import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Sparkline } from "./sparkline";

const meta = {
  title: "UI/Sparkline",
  component: Sparkline,
  args: {
    points: [10, 12, 11, 15, 18, 24],
    labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
  render: (args) => (
    <div className="w-96">
      <Sparkline {...args} />
    </div>
  ),
} satisfies Meta<typeof Sparkline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
