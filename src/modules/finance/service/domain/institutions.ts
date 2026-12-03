import { DomainError } from "@/modules/core/errors";
import {
  listAllInstitutions,
  getInstitutionById,
  insertInstitution,
  updateInstitution,
  deleteInstitutionRow,
} from "../../db/queries/domain/institutions";
import { listAccounts } from "../../db/queries/domain/accounts";
import { listHoldings } from "../../db/queries/domain/investments";

export function getInstitutions() {
  return listAllInstitutions();
}

export function getInstitution(id: number) {
  return getInstitutionById(id) ?? null;
}

export function createInstitution(data: {
  name: string;
  kind: "bank" | "broker" | "amc" | "insurer" | "custodian" | "other";
  country?: string | null;
  notes?: string | null;
}) {
  return insertInstitution(data);
}

export function editInstitution(
  id: number,
  data: {
    name?: string;
    kind?: "bank" | "broker" | "amc" | "insurer" | "custodian" | "other";
    country?: string | null;
    notes?: string | null;
  },
) {
  const existing = getInstitutionById(id);
  if (!existing) throw new DomainError("That institution no longer exists.");
  return updateInstitution(id, data);
}

export function deleteInstitution(id: number) {
  const existing = getInstitutionById(id);
  if (!existing) throw new DomainError("That institution no longer exists.");

  const accounts = listAccounts({ includeArchived: true });
  const linkedAccounts = accounts.filter((a) => a.institutionId === id);
  if (linkedAccounts.length > 0) {
    throw new DomainError(
      `${linkedAccounts.length} account(s) still reference this institution. Remove them first.`,
    );
  }

  const holdings = listHoldings({ includeArchived: true });
  const linkedHoldings = holdings.filter((h) => h.institutionId === id);
  if (linkedHoldings.length > 0) {
    throw new DomainError(
      `${linkedHoldings.length} holding(s) still reference this institution. Remove them first.`,
    );
  }

  return deleteInstitutionRow(id);
}
