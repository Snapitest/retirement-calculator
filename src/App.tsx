import { useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

/* =====================
   TYPES
===================== */

type ProjectionRow = {
  year: number;
  value: number;
  income: number; // annual income
};

/* =====================
   PROJECTIONS
===================== */

function flexibleIncomeProjection(
  startingValue: number,
  realReturn: number,
  rate: number
): ProjectionRow[] {
  let value = startingValue;
  const rows: ProjectionRow[] = [];

  for (let year = 1; year <= 20; year++) {
    const annualIncome = Math.round(value * rate);
    rows.push({ year, value: Math.round(value), income: annualIncome });
    value = Math.max(0, value - annualIncome);
    value *= 1 + realReturn;
  }

  return rows;
}

function fixedIncomeProjection(
  startingValue: number,
  realReturn: number,
  rate: number
): ProjectionRow[] {
  let value = startingValue;
  const annualIncome = Math.round(startingValue * rate);
  const rows: ProjectionRow[] = [];

  for (let year = 1; year <= 40; year++) {
    rows.push({ year, value: Math.round(value), income: annualIncome });
    value -= annualIncome;
    if (value <= 0) break;
    value *= 1 + realReturn;
  }

  return rows;
}

/* =====================
   COMMENTARY
===================== */

function flexibleInsights(rate: number, data: ProjectionRow[]): string[] {
  const startMonthly = data[0].income / 12;
  const endMonthly = data[data.length - 1].income / 12;
  const endValue = data[data.length - 1].value;

  const changePct = ((endMonthly - startMonthly) / startMonthly) * 100;
  const out: string[] = [];

  if (changePct < -20) {
    out.push("Your monthly income declines materially over time in real terms.");
  } else if (changePct < -5) {
    out.push("Your monthly income declines gradually but remains relatively stable.");
  } else {
    out.push("Your monthly income remains broadly stable in real terms.");
  }

  if (endValue > startMonthly * 60) {
    out.push("A meaningful capital buffer remains after 20 years.");
  } else if (endValue > 0) {
    out.push("Capital remains after 20 years, but flexibility is limited.");
  } else {
    out.push("Capital is exhausted within the 20-year projection period.");
  }

  out.push(
    `Starting income is ${rate}% of the investment value at retirement, shown as a monthly amount for budgeting purposes.`
  );

  return out;
}

function fixedInsights(rate: number, data: ProjectionRow[]): string[] {
  const annualIncome = data[0].income;
  const depletion = data.find(r => r.value < annualIncome);
  const out: string[] = [];

  if (depletion) {
    out.push(
      `The investment can no longer sustain the required monthly income after approximately ${depletion.year} years.`
    );
  } else {
    out.push(
      "The investment sustains the required monthly income for the full projection period."
    );
  }

  out.push("Fixed income provides predictable monthly cash flow but less flexibility.");
  out.push(
    `Monthly income is derived from a fixed annual income equal to ${rate}% of the investment value at retirement.`
  );

  return out;
}

/* =====================
   APP
===================== */

export default function App() {
  const [startingValue, setStartingValue] = useState(5_000_000);
  const [nominalReturnPct, setNominalReturnPct] = useState(12);
  const [inflationPct, setInflationPct] = useState(6);
  const [rates, setRates] = useState<number[]>([7, 9, 10]);

  const realReturn = (nominalReturnPct - inflationPct) / 100;
  const optionRefs = useRef<Record<number, HTMLDivElement | null>>({});

  /* =====================
     EXPORT
  ===================== */

  const exportOptionPDF = async (index: number, rate: number) => {
    const container = optionRefs.current[index];
    if (!container) return;

    const pdf = new jsPDF("p", "mm", "a4");
    const sections = Array.from(container.querySelectorAll(".export-section"));
    const today = new Date().toLocaleDateString();
    const headerHeight = 30;

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i] as HTMLElement;
      const title = section.dataset.title ?? "";

      const canvas = await html2canvas(section, {
        scale: 2,
        backgroundColor: "#ffffff"
      });

      const imgData = canvas.toDataURL("image/png");
      const pageWidth = 210;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;

      if (i > 0) pdf.addPage();

      pdf.setFontSize(12);
      pdf.text("Retirement income projection", 10, 10);
      pdf.setFontSize(10);
      pdf.text(`Option – ${rate}% | ${title}`, 10, 16);
      pdf.setFontSize(9);
      pdf.text(
        `Start: R${startingValue.toLocaleString()} | Return: ${nominalReturnPct}% | Inflation: ${inflationPct}% | Real: ${(realReturn * 100).toFixed(1)}%`,
        10,
        22
      );

      pdf.addImage(imgData, "PNG", 0, headerHeight, pageWidth, imgHeight);

      pdf.setFontSize(9);
      pdf.text(
        `Page ${i + 1} | ${today} | Illustrative only – not financial advice`,
        10,
        285
      );
    }

    pdf.save(`retirement-option-${rate}pct.pdf`);
  };

  /* =====================
     RENDER
  ===================== */

  return (
    <div style={{ maxWidth: 1200, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>Retirement calculator</h1>

      <p>
        This tool helps explore how different retirement income strategies may
        affect an investment over time. Monthly income is shown for budgeting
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
        Expected investment return (%):{" "}
        <input
          type="number"
          value={nominalReturnPct}
          onChange={e => setNominalReturnPct(Number(e.target.value))}
        />
      </label>
      <br /><br />

      <label>
        Expected inflation (%):{" "}
        <input
          type="number"
          value={inflationPct}
          onChange={e => setInflationPct(Number(e.target.value))}
        />
      </label>

      <p>
        <strong>Real return:</strong>{" "}
        {(realReturn * 100).toFixed(1)}%
      </p>

      <hr />

      <h2>Income options</h2>

      {rates.map((rate, idx) => (
        <div key={idx} style={{ marginBottom: 8 }}>
          <label>
            Option {idx + 1} (%):{" "}
            <input
              type="number"
              step={0.1}
              value={rate}
              onChange={e => {
                const updated = [...rates];
                updated[idx] = Number(e.target.value);
                setRates(updated);
              }}
            />
          </label>
        </div>
      ))}

      <hr />

      {rates.map((rate, idx) => {
        const flex = flexibleIncomeProjection(startingValue, realReturn, rate / 100);
        const fixed = fixedIncomeProjection(startingValue, realReturn, rate / 100);

        return (
          <div
            key={rate}
           ref={el => {
            optionRefs.current[idx] = el;
          }}
            style={{ marginBottom: 80, borderBottom: "2px solid #ddd" }}
          >
            <h2>Option {idx + 1} – {rate}%</h2>

            <button onClick={() => exportOptionPDF(idx, rate)}>
              Export this option to PDF
            </button>

            {/* FLEXIBLE */}
            <div className="export-section" data-title="Flexible income">
              <h3>Flexible income</h3>

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={flex}>
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line dataKey="value" stroke="#2563eb" name="Fund value" />
                  <Line dataKey="income" stroke="#999" strokeDasharray="5 5" name="Annual income" />
                </LineChart>
              </ResponsiveContainer>

              <table border={1} width="100%" cellPadding={6}>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Monthly income (R)</th>
                    <th>Annual income (R)</th>
                    <th>Fund value (R)</th>
                  </tr>
                </thead>
                <tbody>
                  {flex.slice(0, 10).map(r => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      <td>{Math.round(r.income / 12).toLocaleString()}</td>
                      <td>{r.income.toLocaleString()}</td>
                      <td>{r.value.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul>
              {flexibleInsights(rate, flex).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>

            {/* FIXED */}
            <div className="export-section" data-title="Fixed income">
              <h3>Fixed income</h3>

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={fixed}>
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line dataKey="value" stroke="#dc2626" name="Fund value" />
                  <Line dataKey="income" stroke="#999" strokeDasharray="5 5" name="Annual income" />
                </LineChart>
              </ResponsiveContainer>

              <table border={1} width="100%" cellPadding={6}>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Monthly income (R)</th>
                    <th>Annual income (R)</th>
                    <th>Fund value (R)</th>
                  </tr>
                </thead>
                <tbody>
                  {fixed.slice(0, 10).map(r => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      <td>{Math.round(r.income / 12).toLocaleString()}</td>
                      <td>{r.income.toLocaleString()}</td>
                      <td>{r.value.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul>
              {fixedInsights(rate, fixed).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}