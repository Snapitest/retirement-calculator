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

type AccumulationRow = {
  age: number;
  value: number;
  annualContribution: number;
};

type Phase1Props = {
  onUseForRetirement: (value: number) => void;
};

/* =====================
   CALCULATION
===================== */

function calculateAccumulation(
  currentAge: number,
  retirementAge: number,
  startingValue: number,
  monthlyContribution: number,
  realReturn: number
): AccumulationRow[] {
  const rows: AccumulationRow[] = [];
  let value = startingValue;

  for (let age = currentAge; age <= retirementAge; age++) {
    const annualContribution = monthlyContribution * 12;

    rows.push({
      age,
      value: Math.round(value),
      annualContribution
    });

    value += annualContribution;
    value *= 1 + realReturn;
  }

  return rows;
}

/* =====================
   COMPONENT
===================== */

export default function Phase1Accumulation({
  onUseForRetirement
}: Phase1Props) {
  // Inputs
  const [currentAge, setCurrentAge] = useState(35);
  const [retirementAge, setRetirementAge] = useState(65);
  const [startingValue, setStartingValue] = useState(500_000);
  const [monthlyContribution, setMonthlyContribution] = useState(5_000);
  const [nominalReturn, setNominalReturn] = useState(8);
  const [inflation, setInflation] = useState(4);

  const yearsToRetirement = retirementAge - currentAge;
  const realReturn = (nominalReturn - inflation) / 100;

  const data = useMemo(
    () =>
      calculateAccumulation(
        currentAge,
        retirementAge,
        startingValue,
        monthlyContribution,
        realReturn
      ),
    [currentAge, retirementAge, startingValue, monthlyContribution, realReturn]
  );

  const finalValue = data[data.length - 1]?.value ?? 0;
  const totalContributions =
    monthlyContribution * 12 * yearsToRetirement;
  const growth = finalValue - startingValue - totalContributions;

  const tableRows = [
    ...data.slice(0, 10),
    ...(data.length > 15 ? data.slice(-5) : [])
  ];

  return (
    <div style={{ maxWidth: 1200, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>How much will I have at retirement?</h1>

      <p>
        This calculator estimates how your retirement savings may grow between
        now and retirement. Values are shown in today’s money.
        This is not financial advice.
      </p>

      <h2>Inputs</h2>

      <label>
        Current age:&nbsp;
        <input
          type="number"
          value={currentAge}
          onChange={e => setCurrentAge(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Retirement age:&nbsp;
        <input
          type="number"
          value={retirementAge}
          onChange={e => setRetirementAge(Number(e.target.value))}
        />
      </label>

      <p>
        Years to retirement: <strong>{yearsToRetirement}</strong>
      </p>

      <label>
        Current savings (R):&nbsp;
        <input
          type="number"
          value={startingValue}
          onChange={e => setStartingValue(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Monthly contribution (R):&nbsp;
        <input
          type="number"
          value={monthlyContribution}
          onChange={e => setMonthlyContribution(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Expected return (nominal %):&nbsp;
        <input
          type="number"
          step={0.1}
          value={nominalReturn}
          onChange={e => setNominalReturn(Number(e.target.value))}
        />
      </label>

      <br /><br />

      <label>
        Expected inflation (%):&nbsp;
        <input
          type="number"
          step={0.1}
          value={inflation}
          onChange={e => setInflation(Number(e.target.value))}
        />
      </label>

      <p>
        <strong>Real return:</strong>{" "}
        {(realReturn * 100).toFixed(1)}%
      </p>

      <h2>Results</h2>

      <p>
        <strong>Estimated value at retirement:</strong>{" "}
        R {finalValue.toLocaleString()}
      </p>

      <p>
        <strong>Total contributions:</strong>{" "}
        R {totalContributions.toLocaleString()}
      </p>

      <p>
        <strong>Investment growth:</strong>{" "}
        R {growth.toLocaleString()}
      </p>

      <h2>Projected savings over time</h2>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <XAxis dataKey="age" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line
            dataKey="value"
            stroke="#2563eb"
            name="Total value"
          />
        </LineChart>
      </ResponsiveContainer>

      <h2>Year-by-year summary</h2>

      <table border={1} width="100%" cellPadding={6}>
        <thead>
          <tr>
            <th>Age</th>
            <th>Monthly contribution (R)</th>
            <th>Accumulated annual contribution (R)</th>
            <th>End-of-year value (R)</th>
          </tr>
        </thead>
        <tbody>
          {tableRows.map(r => (
            <tr key={r.age}>
              <td>{r.age}</td>
              <td>{monthlyContribution.toLocaleString()}</td>
              <td>{r.annualContribution.toLocaleString()}</td>
              <td>{r.value.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <br />

      <button
        onClick={() => {
        alert("Phase 1 button clicked");
        onUseForRetirement(finalValue);
      }}
      >
      Use this value in retirement income planner
      </button>
    </div>
  );
}