import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/ui/stat-tile";
import { NoMatches, NoRecords } from "./list-empty";
import { ListToolbar } from "./list-toolbar";
import { DashboardPage, DetailPage, ListPage } from "./page-templates";
import { SaveBar } from "./save-bar";
import { DashboardSkeleton, DetailSkeleton, FormSkeleton, ListSkeleton } from "./skeletons";

const meta = { title: "Patterns/Pages", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const spec = { statuses: ["active", "archived"], sorts: ["name", "newest"] } as const;

export const List: Story = {
  render: () => (
    <ListPage title="Records" description="A list page." actions={<Button>Add</Button>}>
      <ListToolbar
        path="/records"
        spec={spec}
        state={{ query: "", status: "active", sort: "name" }}
        statusLabels={{ active: "Active", archived: "Archived" }}
        sortLabels={{ name: "Name", newest: "Newest" }}
        searchLabel="Search records"
      />
      <NoRecords title="No records yet" description="Add the first one." />
      <NoMatches clearHref="/records" />
    </ListPage>
  ),
};

export const Detail: Story = {
  render: () => (
    <DetailPage title="Record" aside={<StatTile label="Total" value="12" />}>
      <StatTile label="History" value="34" />
      <SaveBar dirty onDiscard={() => {}} />
    </DetailPage>
  ),
};

export const Dashboard: Story = {
  render: () => (
    <DashboardPage
      title="Overview"
      stats={["One", "Two", "Three", "Four"].map((label) => (
        <StatTile key={label} label={label} value="10" />
      ))}
    >
      <StatTile label="Panel" value="1" />
      <StatTile label="Panel" value="2" />
    </DashboardPage>
  ),
};

export const Loading: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      <ListSkeleton />
      <DetailSkeleton />
      <FormSkeleton />
      <DashboardSkeleton />
    </div>
  ),
};
