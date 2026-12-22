# Utility Calculators

**Related:** [returns-analytics.md](./returns-analytics.md) · [debts-loans.md](./debts-loans.md) · [investments.md](./investments.md) · [currency-fx.md](./currency-fx.md)

Route: `app/finance/calculators`. Standalone and stateless — no DB reads or writes, pure client-side math.

**The rule that matters:** the calculators reuse the **same pure functions** that real holdings and loans use (`service/returns.ts`, `service/loans.ts`, `service/deposits.ts`, plus a few pure growth-formula helpers). There is never a second implementation.

**Why:** two implementations drift. If the sandbox XIRR and the portfolio XIRR use different solvers or day-count conventions, the user's "what if" number and their real number disagree for reasons that look like a bug in one of them. One function means a sandbox result and a real result are computed identically, and a fix to the real figure fixes the sandbox too.

| Calculator | Inputs → Output                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SIP        | Monthly amount + expected annual rate + years → future value, total invested, total gain                                                                             |
| Lumpsum    | Principal + rate + years → future value                                                                                                                              |
| CAGR       | Start value + end value + years → CAGR%                                                                                                                              |
| XIRR       | Add/remove dated cash-flow rows freely → XIRR% (same solver as real holdings)                                                                                        |
| IRR        | A list of periodic cash flows → IRR%                                                                                                                                 |
| Inflation  | Present value + inflation rate + years → future equivalent value, plus a "real rate of return" helper (nominal − inflation)                                          |
| EMI / Loan | Principal + rate + tenure → EMI and full amortization schedule (same function as the real Debts view), plus a prepayment-impact sandbox and a refinancing comparison |
| Step-up SIP | Monthly amount + annual step-up % + expected rate + years → future value, total invested, total gain (monthly compounding, amount raised once a year) |
| SWP | Corpus + monthly withdrawal + expected rate + years → remaining corpus, total withdrawn, and the month the corpus runs out (if it does) |
| FD | Principal + rate + tenure (years and months) + compounding (monthly, quarterly, half-yearly, yearly, or simple at maturity) → maturity value and interest |
| RD | Monthly deposit + rate + months → maturity value (quarterly compounding, as Indian banks quote it), total deposited and interest |
| PPF | Yearly deposit + rate (default 7.1%, editable, revised quarterly by the government) + years (minimum 15) → maturity value, total invested, interest; assumes a deposit at the start of each year and annual compounding |
| GST | Amount + rate (5, 12, 18, 28 or custom) + add/remove mode → base, GST, CGST and SGST split, total |

Each calculator takes a currency, defaulting to the base currency; amounts follow the `amount_minor` plus currency convention and the output is formatted with its currency, never bare. Results are labelled as projections from the inputs given — they carry no provenance because nothing is stored.
