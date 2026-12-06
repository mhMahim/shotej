export interface PackOption {
  label: string;
  multiplier: number;
}

export function roundQty(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseGramWeight(unitLabel: string): number | null {
  const clean = unitLabel.trim().toLowerCase();
  const kgMatch = clean.match(/^(\d+(?:\.\d+)?)\s*kg$/);
  if (kgMatch) {
    return Number(kgMatch[1]) * 1000;
  }
  const gmMatch = clean.match(/^(\d+(?:\.\d+)?)\s*g(?:m)?$/);
  if (gmMatch) {
    return Number(gmMatch[1]);
  }
  return null;
}

export function getPackConfig(unitLabel: string): {
  options: PackOption[];
  defaultMultiplier: number;
  minLabel: string | null;
  perUnitLabel: string;
} {
  const clean = unitLabel.trim();
  const lower = clean.toLowerCase();
  const grams = parseGramWeight(clean);

  if (grams === 1000) {
    return {
      options: [
        { label: "250gm", multiplier: 0.25 },
        { label: "500gm", multiplier: 0.5 },
        { label: "1kg", multiplier: 1 },
        { label: "2kg", multiplier: 2 },
      ],
      defaultMultiplier: 1,
      minLabel: "Min. 250gm",
      perUnitLabel: "Per 1kg",
    };
  }

  if (grams === 500) {
    return {
      options: [
        { label: "250gm", multiplier: 0.5 },
        { label: "500gm", multiplier: 1 },
        { label: "1kg", multiplier: 2 },
        { label: "2kg", multiplier: 4 },
      ],
      defaultMultiplier: 1,
      minLabel: "Min. 250gm",
      perUnitLabel: "Per 500gm",
    };
  }

  if (grams === 250) {
    return {
      options: [
        { label: "250gm", multiplier: 1 },
        { label: "500gm", multiplier: 2 },
        { label: "1kg", multiplier: 4 },
      ],
      defaultMultiplier: 1,
      minLabel: null,
      perUnitLabel: "Per 250gm",
    };
  }

  if (grams === 100) {
    return {
      options: [
        { label: "100gm", multiplier: 1 },
        { label: "250gm", multiplier: 2.5 },
        { label: "500gm", multiplier: 5 },
      ],
      defaultMultiplier: 1,
      minLabel: null,
      perUnitLabel: "Per 100gm",
    };
  }

  if (lower === "1 bundle") {
    return {
      options: [
        { label: "1 bundle", multiplier: 1 },
        { label: "2 bundles", multiplier: 2 },
        { label: "3 bundles", multiplier: 3 },
      ],
      defaultMultiplier: 1,
      minLabel: null,
      perUnitLabel: "Per 1 bundle",
    };
  }

  if (lower === "1 pc") {
    return {
      options: [
        { label: "1 pc", multiplier: 1 },
        { label: "2 pcs", multiplier: 2 },
        { label: "4 pcs", multiplier: 4 },
      ],
      defaultMultiplier: 1,
      minLabel: null,
      perUnitLabel: "Per 1 pc",
    };
  }

  return {
    options: [
      { label: clean, multiplier: 1 },
      { label: `2 × ${clean}`, multiplier: 2 },
      { label: `3 × ${clean}`, multiplier: 3 },
    ],
    defaultMultiplier: 1,
    minLabel: null,
    perUnitLabel: `Per ${clean}`,
  };
}

export function formatWeightAmount(unitLabel: string, quantity: number): string {
  const cleanQty = roundQty(quantity);
  const grams = parseGramWeight(unitLabel);

  if (grams !== null) {
    const totalGrams = Math.round(grams * cleanQty);
    if (totalGrams >= 1000) {
      const kgs = roundQty(totalGrams / 1000);
      return `${kgs}kg`;
    }
    return `${totalGrams}gm`;
  }

  const lower = unitLabel.trim().toLowerCase();
  if (lower === "1 bundle") {
    return `${cleanQty} ${cleanQty === 1 ? "bundle" : "bundles"}`;
  }
  if (lower === "1 pc") {
    return `${cleanQty} ${cleanQty === 1 ? "pc" : "pcs"}`;
  }
  if (cleanQty === 1) {
    return unitLabel;
  }
  return `${cleanQty} × ${unitLabel}`;
}
