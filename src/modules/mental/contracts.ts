/**
 * The client-safe half of the `mental` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export interface TodaysMedication {
  id: number;
  name: string;
  dosage: string | null;
  frequency: string | null;
  dosesLoggedToday: number;
}
