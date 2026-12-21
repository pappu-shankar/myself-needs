import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { investmentHoldings } from "../../schema/domain/investment-holdings";
import { investmentCashFlows } from "../../schema/domain/investment-cash-flows";
import { investmentValuations } from "../../schema/domain/investment-valuations";
import { accounts } from "../../schema/domain/accounts";
import { institutions } from "../../schema/domain/institutions";
import { schemeTemplates } from "../../schema/domain/scheme-templates";
import { live, unarchived, type LifecycleScope } from "../lifecycle";

export type NewHolding = typeof investmentHoldings.$inferInsert;
export type NewCashFlow = typeof investmentCashFlows.$inferInsert;
export type NewValuation = typeof investmentValuations.$inferInsert;

export function insertHolding(entry: NewHolding) {
  return getDb().insert(investmentHoldings).values(entry).returning().get();
}

export function updateHolding(id: number, updates: Partial<NewHolding>) {
  // The holdings table has no updated_at column, so nothing is stamped here.
  return getDb()
    .update(investmentHoldings)
    .set(updates)
    .where(eq(investmentHoldings.id, id))
    .returning()
    .get();
}

export function deleteHoldingCascade(id: number) {
  const db = getDb();
  return db.transaction(() => {
    db.delete(investmentValuations).where(eq(investmentValuations.holdingId, id)).run();
    db.delete(investmentCashFlows).where(eq(investmentCashFlows.holdingId, id)).run();
    return db.delete(investmentHoldings).where(eq(investmentHoldings.id, id)).returning().get();
  });
}

/** `null` un-archives. One function for both directions so the column is only written here. */
export function archiveHolding(id: number, archivedAt: string | null) {
  return getDb()
    .update(investmentHoldings)
    .set({ archivedAt })
    .where(eq(investmentHoldings.id, id))
    .returning()
    .get();
}

/** Whether any cash flow or valuation is recorded against the holding. */
export function holdingHasHistory(id: number): boolean {
  const db = getDb();
  const flow = db
    .select({ id: investmentCashFlows.id })
    .from(investmentCashFlows)
    .where(eq(investmentCashFlows.holdingId, id))
    .limit(1)
    .get();
  if (flow) return true;
  return Boolean(
    db
      .select({ id: investmentValuations.id })
      .from(investmentValuations)
      .where(eq(investmentValuations.holdingId, id))
      .limit(1)
      .get(),
  );
}

const HOLDING_COLUMNS = {
  id: investmentHoldings.id,
  type: investmentHoldings.type,
  name: investmentHoldings.name,
  accountId: investmentHoldings.accountId,
  accountName: accounts.name,
  institutionId: investmentHoldings.institutionId,
  institutionName: institutions.name,
  isin: investmentHoldings.isin,
  /** Scaled by UNITS_SCALE (1e6) — never a decimal unit count. Value it
   * with `valueOfUnits`, never by multiplying it yourself. */
  unitsScaled: investmentHoldings.unitsScaled,
  /** Integer basis points, not a percentage. */
  rateBps: investmentHoldings.rateBps,
  currency: investmentHoldings.currency,
  liquidity: investmentHoldings.liquidity,
  /** Whose holding it is — net worth is attributed per entity, so a listing
   * that omitted this could only ever report one scope. */
  entityId: investmentHoldings.entityId,
  /** Allocation dimensions. Null means unclassified, never a default. */
  fundCategory: investmentHoldings.fundCategory,
  sector: investmentHoldings.sector,
  country: investmentHoldings.country,
  marketCapBand: investmentHoldings.marketCapBand,
  maturityDate: investmentHoldings.maturityDate,
  schemeTemplateId: investmentHoldings.schemeTemplateId,
  schemeTemplateName: schemeTemplates.name,
  externalCode: investmentHoldings.externalCode,
  is80cEligible: investmentHoldings.is80cEligible,
  linkedGoalId: investmentHoldings.linkedGoalId,
  notes: investmentHoldings.notes,
  archivedAt: investmentHoldings.archivedAt,
} as const;

export function listHoldings(scope: LifecycleScope = {}) {
  const query = getDb()
    .select(HOLDING_COLUMNS)
    .from(investmentHoldings)
    .leftJoin(accounts, eq(investmentHoldings.accountId, accounts.id))
    .leftJoin(institutions, eq(investmentHoldings.institutionId, institutions.id))
    .leftJoin(schemeTemplates, eq(investmentHoldings.schemeTemplateId, schemeTemplates.id));
  return (scope.includeArchived ? query : query.where(unarchived(investmentHoldings.archivedAt)))
    .orderBy(investmentHoldings.name)
    .all();
}

/** For a goal's detail composition at the app layer — see docs/prd/finance/goal-linked-investments.md. */
export function listHoldingsByGoalId(goalId: number) {
  return getDb()
    .select(HOLDING_COLUMNS)
    .from(investmentHoldings)
    .leftJoin(accounts, eq(investmentHoldings.accountId, accounts.id))
    .leftJoin(institutions, eq(investmentHoldings.institutionId, institutions.id))
    .leftJoin(schemeTemplates, eq(investmentHoldings.schemeTemplateId, schemeTemplates.id))
    .where(
      and(eq(investmentHoldings.linkedGoalId, goalId), unarchived(investmentHoldings.archivedAt)),
    )
    .orderBy(investmentHoldings.name)
    .all();
}

export function getHoldingById(id: number) {
  return getDb().select().from(investmentHoldings).where(eq(investmentHoldings.id, id)).get();
}

export function insertCashFlow(entry: NewCashFlow) {
  return getDb().insert(investmentCashFlows).values(entry).returning().get();
}

/**
 * `asOfDate` (YYYY-MM-DD), when given, only includes flows on/before that
 * date — used for net-worth history. Omit for the full history.
 *
 * Voided flows are excluded, which is what keeps a reported XIRR from moving
 * when a mistyped contribution is corrected: the void plus its replacement
 * net out, rather than both counting.
 */
export function listCashFlowsForHolding(
  holdingId: number,
  asOfDate?: string,
  scope: LifecycleScope = {},
) {
  return getDb()
    .select()
    .from(investmentCashFlows)
    .where(
      and(
        eq(investmentCashFlows.holdingId, holdingId),
        asOfDate ? lte(investmentCashFlows.date, asOfDate) : undefined,
        scope.includeVoided ? undefined : live(investmentCashFlows.voidedAt),
      ),
    )
    .orderBy(desc(investmentCashFlows.date), desc(investmentCashFlows.id))
    .all();
}

/**
 * One cash flow by id with **no** void filter — the two callers that need it
 * (voiding a flow, showing the correction trail) are specifically asking about
 * a row that may already be reversed. Vault scoping comes from `getDb()`, so a
 * correction aimed at another vault's flow finds nothing rather than needing a
 * check of its own.
 */
export function getCashFlowById(id: number) {
  return getDb().select().from(investmentCashFlows).where(eq(investmentCashFlows.id, id)).get();
}

/**
 * Stamps the void. `live(voidedAt)` is in the WHERE rather than a prior read,
 * so a second concurrent void gets `undefined` back instead of overwriting the
 * first reason.
 */
export function markCashFlowVoided(id: number, voidedAt: string, reason: string) {
  return getDb()
    .update(investmentCashFlows)
    .set({ voidedAt, voidReason: reason, updatedAt: sql`(current_timestamp)` })
    .where(and(eq(investmentCashFlows.id, id), live(investmentCashFlows.voidedAt)))
    .returning()
    .get();
}

/**
 * Points a voided flow forward at its replacement, so the trail reads from the
 * mistake to the fix. `isNull(supersededById)` stops a row being re-pointed at
 * a second replacement, which would fork the chain.
 */
export function setCashFlowSupersededBy(id: number, replacementId: number) {
  return getDb()
    .update(investmentCashFlows)
    .set({ supersededById: replacementId, updatedAt: sql`(current_timestamp)` })
    .where(and(eq(investmentCashFlows.id, id), isNull(investmentCashFlows.supersededById)))
    .returning()
    .get();
}

export function listAllCashFlows(scope: LifecycleScope = {}) {
  const query = getDb().select().from(investmentCashFlows);
  return (scope.includeVoided ? query : query.where(live(investmentCashFlows.voidedAt))).all();
}

/** Every holding's flows in one read, ordered as `listCashFlowsForHolding` is. */
export function listAllCashFlowsNewestFirst(scope: LifecycleScope = {}) {
  return getDb()
    .select()
    .from(investmentCashFlows)
    .where(scope.includeVoided ? undefined : live(investmentCashFlows.voidedAt))
    .orderBy(desc(investmentCashFlows.date), desc(investmentCashFlows.id))
    .all();
}

export function listAllValuationsNewestFirst() {
  return getDb()
    .select()
    .from(investmentValuations)
    .orderBy(desc(investmentValuations.date), desc(investmentValuations.id))
    .all();
}

/**
 * One price per holding per day — `(holding_id, date)` is unique, so a second
 * entry for the same day (a re-entered manual price or a repeated NAV refresh)
 * replaces the price instead of failing.
 */
export function upsertValuation(entry: NewValuation) {
  return getDb()
    .insert(investmentValuations)
    .values(entry)
    .onConflictDoUpdate({
      target: [investmentValuations.holdingId, investmentValuations.date],
      set: { priceScaled: entry.priceScaled },
    })
    .returning()
    .get();
}

export function listValuationsForHolding(holdingId: number) {
  return getDb()
    .select()
    .from(investmentValuations)
    .where(eq(investmentValuations.holdingId, holdingId))
    .orderBy(desc(investmentValuations.date))
    .all();
}

/** `asOfDate` (YYYY-MM-DD), when given, only considers valuations on/before that date — used for net-worth history. Omit for the current value. */
export function getLatestValuation(holdingId: number, asOfDate?: string) {
  return getDb()
    .select()
    .from(investmentValuations)
    .where(
      asOfDate
        ? and(
            eq(investmentValuations.holdingId, holdingId),
            lte(investmentValuations.date, asOfDate),
          )
        : eq(investmentValuations.holdingId, holdingId),
    )
    .orderBy(desc(investmentValuations.date), desc(investmentValuations.id))
    .limit(1)
    .get();
}
