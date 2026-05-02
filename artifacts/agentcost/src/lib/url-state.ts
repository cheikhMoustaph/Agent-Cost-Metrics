import { CalculatorInputs, defaultInputs } from './calculations';

// Short keys keep URLs clean
const PARAM_KEYS: Record<keyof CalculatorInputs, string> = {
  users:               'u',
  runsPerUserPerDay:   'r',
  stepsPerRun:         's',
  inputTokensPerStep:  'ti',
  outputTokensPerStep: 'to',
  modelId:             'm',
  toolCostPerRun:      'tc',
  memoryCostPerMonth:  'mc',
  workflowCostPerRun:  'wc',
};

// Reverse map
const KEY_TO_FIELD = Object.fromEntries(
  Object.entries(PARAM_KEYS).map(([field, key]) => [key, field as keyof CalculatorInputs])
);

export function encodeInputsToSearch(inputs: CalculatorInputs): string {
  const params = new URLSearchParams();
  (Object.keys(PARAM_KEYS) as Array<keyof CalculatorInputs>).forEach(field => {
    const val = inputs[field];
    const def = defaultInputs[field];
    // Only include params that differ from defaults to keep URLs short
    if (String(val) !== String(def)) {
      params.set(PARAM_KEYS[field], String(val));
    }
  });
  return params.toString();
}

export function decodeInputsFromSearch(search: string): CalculatorInputs {
  const params = new URLSearchParams(search);
  const result: CalculatorInputs = { ...defaultInputs };

  params.forEach((value, key) => {
    const field = KEY_TO_FIELD[key];
    if (!field) return;

    if (field === 'modelId') {
      result.modelId = value;
    } else {
      const num = parseFloat(value);
      if (!isNaN(num) && num >= 0) {
        (result as unknown as Record<string, number | string>)[field] = num;
      }
    }
  });

  return result;
}

export function buildShareUrl(inputs: CalculatorInputs): string {
  const search = encodeInputsToSearch(inputs);
  const base = window.location.origin + window.location.pathname;
  return search ? `${base}?${search}` : base;
}
