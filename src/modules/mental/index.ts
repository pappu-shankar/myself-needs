import "server-only";
/** Public surface — the only thing other modules/app routes may import from `mental`. */
export {
  getMedications,
  getTodaysMedications,
  getActiveMedicationsCount,
  searchMental,
} from "./service/medications";
