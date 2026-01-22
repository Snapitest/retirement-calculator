
import { useState } from "react";

/* =====================
   PROPS
===================== */

type RetirementCalculatorProps = {
  initialValue?: number;
};

/* =====================
   COMPONENT
===================== */

export default function RetirementCalculator({
  initialValue
}: RetirementCalculatorProps) {

  // 🔑 IMPORTANT CHANGE (this is the whole point)
  const [startingValue, setStartingValue] = useState(
    initialValue ?? 5_000_000
  );

  /* =====================
     ⬇️⬇️⬇️ PASTE YOUR EXISTING PHASE 2 CODE BELOW ⬇️⬇️⬇️
  ===================== */

 return (
  <div
    style={{
      padding: 40,
      background: "#1f2937",
      color: "white",
      fontSize: 24
    }}
  >
    <h1>Phase 2 – Retirement income planner</h1>

    <p>
      Starting value received from Phase 1:
      <strong> R {startingValue.toLocaleString()}</strong>
    </p>

    <label>
      Investment value at retirement (R):
      <input
        type="number"
        value={startingValue}
        onChange={e => setStartingValue(Number(e.target.value))}
        style={{ marginLeft: 10 }}
      />
    </label>
  </div>
);
}