/** Group headings in the search palette, keyed by `SearchResult.type`. A module that adds a new result type adds its label here. */
export const SEARCH_TYPE_LABELS: Record<string, string> = {
  account: "Accounts",
  category: "Categories",
  transaction: "Transactions",
  recurring_rule: "Recurring rules",
  insurance: "Insurance",
  holding: "Investments",
  scheme_template: "Scheme templates",
  metric: "Health metrics",
  medication: "Medications",
  routine: "Gym routines",
  exercise: "Exercises",
  goal: "Goals",
  house_project: "House projects",
  room: "Rooms",
};
