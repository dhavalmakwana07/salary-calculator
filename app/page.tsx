"use client";

import { useMemo, useState } from "react";

type CityType = "metro" | "non-metro";
type PFType = "capped" | "full" | "none";
type Regime = "new" | "old";

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab",
  "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

function parseINR(value: string): number {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

function formatInputINR(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return "";
  return parseInt(digits, 10).toLocaleString("en-IN");
}

function formatINR(num: number): string {
  const rounded = Math.round(num);
  if (rounded === 0) return "₹0";
  const absNum = Math.abs(rounded).toLocaleString("en-IN");
  return `${rounded < 0 ? "-₹" : "₹"}${absNum}`;
}

function formatLakhs(num: number): string {
  return `₹${(num / 100000).toFixed(2)}L`;
}

function calculatePF(basic: number, pfType: PFType) {
  if (pfType === "none") {
    return { employerPF: 0, employeePF: 0 };
  }

  const pfBase = pfType === "capped" ? Math.min(basic, 15000 * 12) : basic;
  return {
    employerPF: Math.round(pfBase * 0.12),
    employeePF: Math.round(pfBase * 0.12)
  };
}

function calculateGratuity(basicAnnual: number) {
  return Math.round(basicAnnual * 0.0481);
}

function calculateProfessionalTax(state: string, monthlyGross: number) {
  switch (state) {
    case "Maharashtra":
      if (monthlyGross <= 7500) return 0;
      if (monthlyGross <= 10000) return 175 * 12;
      return 200 * 11 + 300;
    case "Karnataka":
      if (monthlyGross <= 24999) return 0;
      return 200 * 11 + 300;
    case "West Bengal":
      if (monthlyGross <= 10000) return 0;
      if (monthlyGross <= 15000) return 110 * 12;
      if (monthlyGross <= 25000) return 130 * 12;
      if (monthlyGross <= 40000) return 150 * 12;
      return 200 * 12;
    case "Telangana":
    case "Andhra Pradesh":
      if (monthlyGross <= 15000) return 0;
      if (monthlyGross <= 20000) return 150 * 12;
      return 200 * 12;
    case "Tamil Nadu":
      if (monthlyGross <= 21000) return 0;
      if (monthlyGross <= 30000) return 360;
      if (monthlyGross <= 45000) return 850;
      if (monthlyGross <= 60000) return 1860;
      if (monthlyGross <= 75000) return 2050;
      return 2500;
    case "Gujarat":
      if (monthlyGross <= 12000) return 0;
      return 2400;
    case "Punjab":
      if (monthlyGross <= 20833) return 0;
      return 2400;
    case "Delhi":
    case "Haryana":
    case "Uttar Pradesh":
    case "Rajasthan":
    case "Uttarakhand":
    case "Himachal Pradesh":
    case "Jammu & Kashmir":
    case "Goa":
    case "Arunachal Pradesh":
      return 0;
    default:
      return 2500;
  }
}

function calcNewRegimeTax(taxable: number) {
  if (taxable <= 0) return 0;

  let tax = 0;
  let remaining = taxable;
  const slabs = [
    { limit: 400000, rate: 0 },
    { limit: 400000, rate: 0.05 },
    { limit: 400000, rate: 0.1 },
    { limit: 400000, rate: 0.15 },
    { limit: 400000, rate: 0.2 },
    { limit: 400000, rate: 0.25 },
    { limit: Infinity, rate: 0.3 }
  ];

  for (const slab of slabs) {
    const chunk = Math.min(remaining, slab.limit);
    tax += chunk * slab.rate;
    remaining -= chunk;
    if (remaining <= 0) break;
  }

  if (taxable <= 1200000) {
    tax = Math.max(0, tax - Math.min(tax, 60000));
  } else if (taxable <= 1275000) {
    tax = Math.min(tax, taxable - 1200000);
  }

  return Math.round(tax * 1.04);
}

function calcOldRegimeTax(taxable: number) {
  if (taxable <= 0) return 0;

  let tax = 0;
  if (taxable <= 250000) tax = 0;
  else if (taxable <= 500000) tax = (taxable - 250000) * 0.05;
  else if (taxable <= 1000000) tax = 12500 + (taxable - 500000) * 0.2;
  else tax = 112500 + (taxable - 1000000) * 0.3;

  if (taxable <= 500000) {
    tax = Math.max(0, tax - Math.min(tax, 12500));
  }

  return Math.round(tax * 1.04);
}

function getBreakeven(ctc: number) {
  if (ctc <= 1500000) return 425000;
  if (ctc <= 2000000) return 708000;
  if (ctc <= 2500000) return 800000;
  return 850000;
}

function getTaxTip(ctc: number, winningRegime: Regime, newTax: number, oldTax: number) {
  if (ctc <= 1275000) {
    return {
      type: "success" as const,
      title: "Zero tax!",
      text: "Your income is under ₹12.75L, so the new regime can bring your tax down to zero. No paperwork maze, no deduction circus."
    };
  }

  if (ctc <= 2000000 && winningRegime === "new") {
    return {
      type: "info" as const,
      title: "New regime is better for you",
      text: `You save ${formatINR(oldTax - newTax)} annually with the new regime. The old regime only starts to compete if you can claim roughly ${formatINR(getBreakeven(ctc))}+ in deductions.`
    };
  }

  return {
    type: "info" as const,
    title: "Consider your deductions carefully",
    text: `At this income level, the old regime becomes meaningful only if you can genuinely claim around ${formatINR(getBreakeven(ctc))}+ in deductions through HRA, 80C, home loan, 80D, or NPS.`
  };
}

export default function Page() {
  const [ctcInput, setCtcInput] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [cityType, setCityType] = useState<CityType>("metro");
  const [pfType, setPfType] = useState<PFType>("capped");

  const ctcValue = parseINR(ctcInput);

  const calculated = useMemo(() => {
    if (!ctcValue) return null;

    const basic = Math.round(ctcValue * 0.4);
    const hra = Math.round(basic * (cityType === "metro" ? 0.5 : 0.4));
    const { employerPF, employeePF } = calculatePF(basic, pfType);
    const gratuity = calculateGratuity(basic);
    const insurance = 12000;
    const employerNPS = 0;
    const specialAllowance = Math.max(0, ctcValue - basic - hra - employerPF - gratuity - insurance);

    const grossSalary = ctcValue - employerPF - gratuity - insurance - employerNPS;
    const professionalTax = calculateProfessionalTax(stateName, grossSalary / 12);
    const employeeESI = grossSalary / 12 <= 21000 ? Math.round(grossSalary * 0.0075) : 0;

    let taxableIncomeNew = Math.max(0, grossSalary - 75000);
    const taxableIncomeOld = Math.max(0, grossSalary - Math.min(hra, basic * (cityType === "metro" ? 0.5 : 0.4)) - Math.min(employeePF, 150000) - 50000 - professionalTax);

    const newRegimeTax = calcNewRegimeTax(taxableIncomeNew);
    const oldRegimeTax = calcOldRegimeTax(taxableIncomeOld);

    const annualTax = Math.min(newRegimeTax, oldRegimeTax);
    const winningRegime: Regime = newRegimeTax <= oldRegimeTax ? "new" : "old";
    const savingsAnnual = Math.abs(newRegimeTax - oldRegimeTax);
    const annualInHand = grossSalary - employeePF - professionalTax - annualTax - employeeESI;
    const monthlyInHand = Math.round(annualInHand / 12);
    const effectiveTaxRate = grossSalary > 0 ? ((annualTax / grossSalary) * 100).toFixed(1) : "0.0";

    return {
      basic,
      hra,
      employerPF,
      employeePF,
      gratuity,
      insurance,
      specialAllowance,
      grossSalary,
      professionalTax,
      employeeESI,
      annualTax,
      annualInHand,
      monthlyInHand,
      effectiveTaxRate,
      winningRegime,
      savingsAnnual,
      newRegimeTax,
      oldRegimeTax
    };
  }, [ctcValue, cityType, pfType, stateName]);

  const tip = useMemo(() => {
    if (!calculated || !ctcValue) return null;
    return getTaxTip(ctcValue, calculated.winningRegime, calculated.newRegimeTax, calculated.oldRegimeTax);
  }, [calculated, ctcValue]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "CTC to In-Hand Salary Calculator India FY 2025-26",
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
    url: "https://salary.perplexify.in",
    description:
      "Calculate your in-hand salary from CTC instantly. Includes PF, gratuity, professional tax, income tax in both old and new regimes.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR"
    }
  };

  return (
    <main className="page-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="container">
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 14,
            marginBottom: 20
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontWeight: 700,
                fontSize: 24,
                letterSpacing: "-0.03em"
              }}
            >
              <span>⚡</span>
              <span className="gradient-text">Perplexify</span>
            </div>
            <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>
              salary calculator
            </div>
          </div>
          <div className="badge">FY 2025-26</div>
        </header>

        <section className="card" style={{ padding: 18, marginBottom: 18 }}>
          <div style={{ display: "grid", gap: 14 }}>
            <div>
              <label
                htmlFor="ctc"
                className="muted"
                style={{ display: "block", marginBottom: 8, fontSize: 14 }}
              >
                Annual CTC (₹)
              </label>
              <input
                id="ctc"
                inputMode="numeric"
                value={ctcInput}
                onChange={(e) => setCtcInput(formatInputINR(e.target.value))}
                placeholder="12,00,000"
                style={{
                  width: "100%",
                  padding: "18px 16px",
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "-0.03em"
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label
                  htmlFor="state"
                  className="muted"
                  style={{ display: "block", marginBottom: 8, fontSize: 14 }}
                >
                  State
                </label>
                <select
                  id="state"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  style={{ width: "100%", padding: "14px 12px" }}
                >
                  {STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cityType"
                  className="muted"
                  style={{ display: "block", marginBottom: 8, fontSize: 14 }}
                >
                  City type
                </label>
                <select
                  id="cityType"
                  value={cityType}
                  onChange={(e) => setCityType(e.target.value as CityType)}
                  style={{ width: "100%", padding: "14px 12px" }}
                >
                  <option value="metro">Metro</option>
                  <option value="non-metro">Non-metro</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="pfType"
                className="muted"
                style={{ display: "block", marginBottom: 8, fontSize: 14 }}
              >
                PF type
              </label>
              <select
                id="pfType"
                value={pfType}
                onChange={(e) => setPfType(e.target.value as PFType)}
                style={{ width: "100%", padding: "14px 12px" }}
              >
                <option value="capped">Capped ₹1,800/mo</option>
                <option value="full">12% of full basic</option>
                <option value="none">No PF</option>
              </select>
            </div>
          </div>
        </section>

        {calculated && (
          <>
            <section className="card" style={{ padding: 20, marginBottom: 18 }}>
              <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>
                Monthly in-hand salary
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 36,
                  lineHeight: 1.05,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                  marginBottom: 10
                }}
              >
                {formatINR(calculated.monthlyInHand)}
              </div>
              <div className="muted" style={{ fontSize: 14 }}>
                via <strong style={{ color: "var(--text-primary)" }}>{calculated.winningRegime}</strong>{" "}
                regime · saves {formatINR(Math.round(calculated.savingsAnnual / 12))}/mo vs other regime
              </div>
            </section>

            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 12,
                marginBottom: 18
              }}
            >
              <div className="card" style={{ padding: 14 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Annual in-hand
                </div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                  {formatINR(calculated.annualInHand)}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Total annual tax
                </div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                  {formatINR(calculated.annualTax)}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Effective tax rate
                </div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                  {calculated.effectiveTaxRate}%
                </div>
              </div>
            </section>

            <section className="card" style={{ padding: 18, marginBottom: 18 }}>
              <h2 className="section-title" style={{ marginBottom: 14 }}>
                CTC breakdown
              </h2>

              <div style={{ display: "grid", gap: 10 }}>
                {[
                  ["Basic", calculated.basic],
                  ["HRA", calculated.hra],
                  ["Special Allowance", calculated.specialAllowance],
                  ["Employer PF", calculated.employerPF],
                  ["Gratuity", calculated.gratuity],
                  ["Insurance", calculated.insurance]
                ].map(([label, amount]) => (
                  <div
                    key={String(label)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      fontSize: 15
                    }}
                  >
                    <span>{label}</span>
                    <span className="mono">{formatINR(Number(amount))}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="card" style={{ padding: 18, marginBottom: 18 }}>
              <h2 className="section-title" style={{ marginBottom: 14 }}>
                Monthly deductions
              </h2>
              <div style={{ display: "grid", gap: 12 }}>
                {[
                  ["Employee PF", calculated.employeePF / 12],
                  ["Professional tax", calculated.professionalTax / 12],
                  ["Income tax (TDS)", calculated.annualTax / 12]
                ].map(([label, amount]) => (
                  <div
                    key={String(label)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      fontSize: 15
                    }}
                  >
                    <span className="muted">{label}</span>
                    <span className="mono">-{formatINR(Number(amount))}</span>
                  </div>
                ))}
              </div>
            </section>

            <section
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginBottom: 18
              }}
            >
              {[
                {
                  regime: "new",
                  tax: calculated.newRegimeTax,
                  win: calculated.winningRegime === "new"
                },
                {
                  regime: "old",
                  tax: calculated.oldRegimeTax,
                  win: calculated.winningRegime === "old"
                }
              ].map((card) => (
                <div
                  key={card.regime}
                  className="card"
                  style={{
                    padding: 16,
                    border: card.win ? "2px solid #4d71ff" : "1px solid var(--border)"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 10
                    }}
                  >
                    <div style={{ fontSize: 16, fontWeight: 600, textTransform: "capitalize" }}>
                      {card.regime} regime
                    </div>
                    {card.win && (
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#dbe4ff",
                          background: "rgba(77,113,255,0.18)",
                          border: "1px solid rgba(77,113,255,0.3)",
                          padding: "6px 8px",
                          borderRadius: 999
                        }}
                      >
                        Better for you
                      </div>
                    )}
                  </div>
                  <div className="mono" style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
                    {formatINR(card.tax)}
                  </div>
                  {!card.win && (
                    <div className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
                      needs {formatLakhs(getBreakeven(ctcValue))}+ deductions to win
                    </div>
                  )}
                </div>
              ))}
            </section>

            {tip && (
              <section
                className={tip.type === "success" ? "success-box" : "info-box"}
                style={{ marginBottom: 18 }}
              >
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{tip.title}</div>
                <div>{tip.text}</div>
              </section>
            )}
          </>
        )}

        <section className="card seo-content">
          <h2>How to calculate in-hand salary from CTC</h2>
          <p>
            In-hand salary is not the same as your CTC. Cost to Company includes both the money you receive and the costs your employer incurs on your behalf. Items like employer PF, gratuity, insurance, and sometimes employer NPS live inside CTC even though they do not land in your bank account each month.
          </p>
          <p>
            To estimate take-home salary correctly, you start with annual CTC, split it into salary components, subtract employer-side costs to get gross salary, and then reduce employee deductions such as employee PF, professional tax, and income tax. The result is your annual in-hand salary, which can then be divided by twelve for a monthly estimate.
          </p>
          <p>
            This calculator uses a practical Indian salary structure for FY 2025-26. If you do not know your exact breakup, it assumes a sensible default split where basic salary is 40% of CTC, HRA is linked to basic, employer PF is capped by default, gratuity is provisioned, and special allowance acts as the balancing figure.
          </p>

          <h3>CTC components explained</h3>
          <p>
            Basic salary is the anchor component in most salary structures. It influences several other values including HRA, PF, gratuity, and employer NPS limits. House Rent Allowance is usually a percentage of basic and may provide tax relief in the old tax regime if you live in rented accommodation and qualify for exemption.
          </p>
          <p>
            Special allowance is the balancing bucket. Once fixed items like basic, HRA, PF, gratuity, and insurance are set, special allowance absorbs the remaining amount so the total structure still equals your CTC. Variable pay or bonus is optional and fully taxable. Employer PF and gratuity are especially important because they widen the gap between offer-letter CTC and your actual monthly bank credit.
          </p>

          <h3>Old vs new tax regime: which is better for you?</h3>
          <p>
            For many salaried employees, the new tax regime is now the simpler default. It offers lower slab rates and a powerful rebate structure, especially for taxable income up to ₹12 lakh under FY 2025-26 rules. After applying standard deduction and rebate, many salaried professionals can end up paying zero tax under the new regime.
          </p>
          <p>
            The old regime can still win, but only if you genuinely use deductions well. The big levers are HRA exemption, Section 80C investments, home loan interest, medical insurance under 80D, and additional NPS contributions. If your deductions are modest or mostly limited to employee PF, the new regime often stays ahead.
          </p>

          <h3>Professional tax by state</h3>
          <p>
            Professional tax is one of those small deductions that quietly changes your take-home depending on where you work. It is levied by states, not by the central government, and the slabs vary across India. Some states charge nothing at all. Others use monthly or half-yearly slabs that effectively translate into annual deductions of around ₹2,400 to ₹2,500 for many salaried employees.
          </p>
          <p>
            Because of this state-level variation, two employees with the same CTC can still see slightly different monthly in-hand amounts. This calculator includes state-wise logic so the estimate feels closer to a real payslip instead of a generic national average.
          </p>

          <h3>How PF and gratuity affect your take-home</h3>
          <p>
            Provident Fund has a double effect. Employer PF is counted inside CTC, so it reduces the gross salary available to you. Employee PF is then deducted from salary again, lowering your monthly in-hand. This is why high PF structures can make an offer look generous on paper but more modest once the bank credit appears.
          </p>
          <p>
            Gratuity works differently. It is usually an employer provision, not a monthly payout. It stays inside CTC as a future benefit linked to tenure, but it still reduces the salary you effectively take home today. PF and gratuity are not bad things, but they explain the hidden trapdoor between headline CTC and actual take-home pay.
          </p>
        </section>

        <footer className="footer">
          <div>Built by Perplexify Digital · salary.perplexify.in</div>
          <div style={{ marginTop: 6 }}>Data accurate for FY 2025-26 (AY 2026-27)</div>
          <div className="footer-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
