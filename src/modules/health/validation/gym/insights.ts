import { z } from "zod";

export const dismissGymInsightSchema = z.object({ id: z.string().trim().min(1).max(300) });
