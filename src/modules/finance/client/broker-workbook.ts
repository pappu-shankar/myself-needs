/** Browser entry for the workbook reader, kept apart so its parser loads only on demand. */
export { readBrokerHoldingsWorkbook } from "../importers/broker-holdings-xlsx";
export type { BrokerHoldingCandidate } from "../importers/broker-holdings-xlsx";
