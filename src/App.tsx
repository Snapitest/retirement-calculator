import { useState } from "react";
import Phase1Accumulation from "./Phase1Accumulation";
import RetirementCalculator from "./RetirementCalculator";

export default function App() {
  const [retirementValue, setRetirementValue] = useState<number | null>(null);

  if (retirementValue === null) {
    return (
      <Phase1Accumulation
        onUseForRetirement={(value) => {
          alert("App received value: " + value);
          setRetirementValue(value);
        }}
      />
    );
  }

  return <RetirementCalculator initialValue={retirementValue} />;
}