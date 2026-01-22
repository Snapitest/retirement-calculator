import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

/* =====================
   TYPES
===================== */

type LumpSum = {
  enabled: boolean;
  year: number;
  amount: number;
};

type ProjectionRow = {
  year: number;
  fundValue: number;
  annualIncome: number;
  monthlyIncome: number;
};

type Props = {
  initialValue?: number;
};

/* =====================
   CALCULATIONS
===================== */

function projectFlexibleIncome(
  startValue: number,
  realReturn: number,
  incomeRate: number,
  years: number,
  lumpSums: LumpSum[]
): ProjectionRow[] {
  let value = startValue;
  const rows: ProjectionRow[] = [];

  for (let year = 1; year <= years; year++) {
    const annualIncome = value * incomeRate;
    value -= annualIncome;

    lumpSums.forEach(ls => {
      if (ls.enabled && ls.year === year) {
        value -= ls.amount;
      }
    });

    value *= 1 + realReturn;

    rows.push({
      year,
      fundValue: Math.max(0, Math.round(value)),
      annualIncome: Math.round(annualIncome),
      monthlyIncome: Math.round(annualIncome / 12)
    });

    if (value <= 0) break;
  }

  return rows;
}

function projectFixedIncome(
  startValue: number,
  realReturn: number,
  incomeRate: number,
  years: number,
  lumpSums: LumpSum[]
): ProjectionRow[] {
  const fixedAnnualIncome = startValue * incomeRate;
  let value = startValue;
  const rows: ProjectionRow[] = [];

  for (let year = 1; year <= years; year++) {
    value -= fixedAnnualIncome;

    lumpSums.forEach(ls => {
      if (ls.enabled && ls.year === year) {
        value -= ls.amount;
      }
    });

    value *= 1 + realReturn;

    rows.push({
      year,
      fundValue: Math.max(0, Math.round(value)),
      annualIncome: Math.round(fixedAnnualIncome),
      monthlyIncome: Math.round(fixedAnnualIncome / 12)
    });

    if (value <= fixedAnnualIncome) break;
  }

  return rows;
}

/* =====================
   EXPORT
===================== */

function exportOptionToCSV(
  optionLabel: string,
  rate: number,
  rows: ProjectionRow[],
  assumptions: {
    startingValue: number;
    realReturn: number;
  }
) {
  const header = [
    "Option",
    "Year",
    "Annual income",
    "Monthly income",
    "Fund value end of year"
  ];

  const assumptionsBlock = [
    `Option: ${optionLabel}`,
    `Income rate: ${(rate * 100).toFixed(1)}%`,
    `Starting value: ${assumptions.startingValue}`,
    `Real return: ${(assumptions.realReturn * 100).toFixed(1)}%`,
    ""
  ];

  const dataRows = rows.map(r =>
    [
      optionLabel,
      r.year,
      r.annualIncome,
      r.monthlyIncome,
      r.fundValue
    ].join(",")
  );

  const csv =
    assumptionsBlock.join("\n") +
    "\n" +
    header.join(",") +
    "\n" +
    dataRows.join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `retirement-${optionLabel}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

/* =====================
   COMPONENT
===================== */

export default function RetirementCalculator({ initialValue }: Props) {
  const [startingValue, setStartingValue] = useState(
    initialValue ?? 5_000_000
  );
  const [nominalReturn, setNominalReturn] = useState(8);
  const [inflation, setInflation] = useState(4);
  const years = 30;

  const [rates, setRates] = useState([0.07, 0.09, 0.10]);

  const [lumpSums, setLumpSums] = useState<LumpSum[]>([
    { enabled: false, year: 3, amount: 150_000 },
    { enabled: false, year: 7, amount: 250_000 },
    { enabled: false, year: 12, amount: 200_000 },
    { enabled: false, year: 18, amount: 300_000 }
  ]);

  const realReturn = (nominalReturn - inflation) / 100;

  const projections = useMemo(() => {
    return rates.map(rate => ({
      rate,
      flexible: projectFlexibleIncome(
        startingValue,
        realReturn,
        rate,
        years,
        lumpSums
      ),
      fixed: projectFixedIncome(
        startingValue,
        realReturn,
        rate,
        years,
        lumpSums
      )
    }));
  }, [startingValue, realReturn, rates, years, lumpSums]);

  return (
    <div style={{ maxWidth: 1300, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>Retirement income planner</h1>

      <p>
        This tool explores how different retirement income strategies affect
        the longevity of your investment. Monthly income is shown for budgeting
        purposes. This is not financial advice.
      </p>

      <hr />

      <h2>Assumptions</h2>

      <label>
        Investment value at retirement (R):{" "}
        <input
          type="number"
          value={startingValue}
          onChange={e => setStartingValue(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Expected return (%):{" "}
        <input
          type="number"
          value={nominalReturn}
          onChange={e => setNominalReturn(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Expected inflation (%):{" "}
        <input
          type="number"
          value={inflation}
          onChange={e => setInflation(Number(e.target.value))}
        />
      </label>

      <p>
        <strong>Real return:</strong> {(realReturn * 100).toFixed(1)}%
      </p>

      <hr />

      <h2>Income options (%)</h2>

      {rates.map((r, i) => (
        <label key={i} style={{ marginRight: 20 }}>
          Option {i + 1}:{" "}
          <input
            type="number"
            step={0.1}
            value={r * 100}
            onChange={e => {
              const updated = [...rates];
              updated[i] = Number(e.target.value) / 100;
              setRates(updated);
            }}
          />
        </label>
      ))}

      <hr />

      <h2>Planned one-off withdrawals</h2>

      {lumpSums.map((ls, i) => (
        <div key={i}>
          <input
            type="checkbox"
            checked={ls.enabled}
            onChange={e => {
              const copy = [...lumpSums];
              copy[i].enabled = e.target.checked;
              setLumpSums(copy);
            }}
          />
          &nbsp; Year{" "}
          <input
            type="number"
            value={ls.year}
            onChange={e => {
              const copy = [...lumpSums];
              copy[i].year = Number(e.target.value);
              setLumpSums(copy);
            }}
            style={{ width: 60 }}
          />
          &nbsp; Amount (R){" "}
          <input
            type="number"
            value={ls.amount}
            onChange={e => {
              const copy = [...lumpSums];
              copy[i].amount = Number(e.target.value);
              setLumpSums(copy);
            }}
          />
        </div>
      ))}

      <hr />

      {projections.map((p, idx) => (
        <div key={idx} style={{ marginBottom: 80 }}>
          <h2>Option {idx + 1} – {(p.rate * 100).toFixed(1)}%</h2>

          <button
            onClick={() =>
              exportOptionToCSV(
                `Option-${idx + 1}`,
                p.rate,
                p.flexible,
                { startingValue, realReturn }
              )
            }
          >
            Export Option {idx + 1} (Flexible income) to CSV
          </button>

          <h3>Flexible income</h3>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={p.flexible}>
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line dataKey="fundValue" stroke="#2563eb" name="Fund value" />
              <Line
                dataKey="monthlyIncome"
                stroke="#10b981"
                strokeDasharray="4 4"
                name="Monthly income"
              />
            </LineChart>
          </ResponsiveContainer>

          <h3>Fixed income</h3>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={p.fixed}>
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line dataKey="fundValue" stroke="#ef4444" name="Fund value" />
              <Line
                dataKey="monthlyIncome"
                stroke="#6b7280"
                strokeDasharray="4 4"
                name="Monthly income"
              />
            </LineChart>
          </ResponsiveContainer>

          <h3>Year-by-year table (Flexible income)</h3>

          <table border={1} width="100%" cellPadding={6}>
            <thead>
              <tr>
                <th>Year</th>
                <th>Annual income (R)</th>
                <th>Monthly income (R)</th>
                <th>Fund value end of year (R)</th>
              </tr>
            </thead>
            <tbody>
              {p.flexible.map(r => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{r.annualIncome.toLocaleString()}</td>
                  <td>{r.monthlyIncome.toLocaleString()}</td>
                  <td>{r.fundValue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}