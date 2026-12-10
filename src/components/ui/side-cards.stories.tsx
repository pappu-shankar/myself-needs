import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FactsCard, NextCard, TipCard } from "./side-cards";

const meta = {
  title: "UI/SideCards",
  component: FactsCard,
  parameters: { layout: "centered" },
} satisfies Meta<typeof FactsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Facts: Story = {
  args: {
    title: "Pace",
    rows: [
      { label: "Used", value: "80%", hint: "of ₹54,000" },
      { label: "Month gone", value: "26%" },
      { label: "Left", value: "₹10,850", hint: "23 days" },
    ],
    href: "/finance/budgets",
    link: "Budgets",
  },
  render: (args) => (
    <div className="w-80">
      <FactsCard {...args} />
    </div>
  ),
};

export const Tip: Story = {
  args: { title: "", rows: [] },
  render: () => (
    <div className="w-80">
      <TipCard title="Nothing is saved">Calculators only work out numbers.</TipCard>
    </div>
  ),
};

export const Next: Story = {
  args: { title: "", rows: [] },
  render: () => (
    <div className="w-80">
      <NextCard
        items={[
          {
            title: "Name your banks",
            detail: "Group accounts by platform",
            href: "/",
            action: "Open",
          },
        ]}
      />
    </div>
  ),
};
