/**
 * CM. Agent Cost Calculator — Module E: Infrastructure Cost Engine
 *
 * Covers fixed and usage-scaled infrastructure line items:
 * Hosting, Databases, Vector DBs, Storage, Compute/GPU, Serverless Functions,
 * Bandwidth/Egress, Monitoring/Observability, and Third-Party APIs.
 */

import { MONTHS_PER_YEAR, nonNegative, preciseSum, safeDivide } from './decimal';

export type InfraCategory =
  | 'hosting'
  | 'database'
  | 'vector_db'
  | 'storage'
  | 'compute'
  | 'serverless'
  | 'bandwidth'
  | 'monitoring'
  | 'third_party_api';

export interface InfraLineItem {
  id: string;
  category: InfraCategory;
  label: string;
  providerHint: string;
  enabled: boolean;
  fixedMonthlyUsd: number;
  /** Variable cost per unit (e.g., per GB, per 1M invocations) */
  unitPriceUsd: number;
  monthlyUnits: number;
  unitLabel: string;
}

export interface InfraInputs {
  items: InfraLineItem[];
  contingencyPercent: number;
}

export interface InfraResults {
  items: Array<InfraLineItem & { monthlyTotal: number; sharePercent: number }>;
  fixedMonthlyTotal: number;
  variableMonthlyTotal: number;
  subtotalMonthly: number;
  contingencyMonthly: number;
  monthlyTotal: number;
  yearlyTotal: number;
}

export const defaultInfraInputs: InfraInputs = {
  contingencyPercent: 10,
  items: [
    {
      id: 'inf-hosting',
      category: 'hosting',
      label: 'Web / API Hosting',
      providerHint: 'Vercel / Fly.io / Railway / VPS',
      enabled: true,
      fixedMonthlyUsd: 20,
      unitPriceUsd: 0,
      monthlyUnits: 0,
      unitLabel: 'seats/instances',
    },
    {
      id: 'inf-db',
      category: 'database',
      label: 'Primary Database',
      providerHint: 'PostgreSQL / Supabase / Neon',
      enabled: true,
      fixedMonthlyUsd: 25,
      unitPriceUsd: 0.12,
      monthlyUnits: 10,
      unitLabel: 'GB storage',
    },
    {
      id: 'inf-vector',
      category: 'vector_db',
      label: 'Vector Database',
      providerHint: 'Pinecone / Qdrant / pgvector',
      enabled: true,
      fixedMonthlyUsd: 25,
      unitPriceUsd: 0.5,
      monthlyUnits: 4,
      unitLabel: 'M vectors',
    },
    {
      id: 'inf-storage',
      category: 'storage',
      label: 'Object Storage',
      providerHint: 'S3 / Cloudflare R2',
      enabled: true,
      fixedMonthlyUsd: 0,
      unitPriceUsd: 0.02,
      monthlyUnits: 50,
      unitLabel: 'GB',
    },
    {
      id: 'inf-compute',
      category: 'compute',
      label: 'Dedicated Compute / GPU',
      providerHint: 'Workers / ECS / RunPod',
      enabled: false,
      fixedMonthlyUsd: 80,
      unitPriceUsd: 0,
      monthlyUnits: 0,
      unitLabel: 'hours',
    },
    {
      id: 'inf-serverless',
      category: 'serverless',
      label: 'Serverless Functions',
      providerHint: 'AWS Lambda / Edge Functions',
      enabled: true,
      fixedMonthlyUsd: 0,
      unitPriceUsd: 0.2,
      monthlyUnits: 5,
      unitLabel: 'M invocations',
    },
    {
      id: 'inf-bandwidth',
      category: 'bandwidth',
      label: 'Bandwidth & Egress',
      providerHint: 'CDN / Cloud egress',
      enabled: true,
      fixedMonthlyUsd: 0,
      unitPriceUsd: 0.09,
      monthlyUnits: 40,
      unitLabel: 'GB egress',
    },
    {
      id: 'inf-monitoring',
      category: 'monitoring',
      label: 'Monitoring & LLM Tracing',
      providerHint: 'Langfuse / Datadog / Sentry',
      enabled: true,
      fixedMonthlyUsd: 29,
      unitPriceUsd: 0,
      monthlyUnits: 0,
      unitLabel: 'events',
    },
    {
      id: 'inf-api',
      category: 'third_party_api',
      label: 'Third-Party APIs',
      providerHint: 'Email / SMS / Auth / Search',
      enabled: true,
      fixedMonthlyUsd: 15,
      unitPriceUsd: 0.001,
      monthlyUnits: 5000,
      unitLabel: 'calls',
    },
  ],
};

export function calculateInfraCosts(inputs: InfraInputs): InfraResults {
  const mapped = inputs.items.map(item => {
    if (!item.enabled) {
      return { ...item, fixedMonthlyUsd: nonNegative(item.fixedMonthlyUsd), monthlyTotal: 0, sharePercent: 0 };
    }
    const fixed = nonNegative(item.fixedMonthlyUsd);
    const variable = nonNegative(item.unitPriceUsd) * nonNegative(item.monthlyUnits);
    return {
      ...item,
      fixedMonthlyUsd: fixed,
      variablePart: variable,
      monthlyTotal: fixed + variable,
      sharePercent: 0,
    };
  });

  const fixedMonthlyTotal = preciseSum(
    inputs.items.map(i => (i.enabled ? nonNegative(i.fixedMonthlyUsd) : 0))
  );
  const variableMonthlyTotal = preciseSum(
    inputs.items.map(i =>
      i.enabled ? nonNegative(i.unitPriceUsd) * nonNegative(i.monthlyUnits) : 0
    )
  );
  const subtotalMonthly = fixedMonthlyTotal + variableMonthlyTotal;
  const contingencyRate = Math.min(100, nonNegative(inputs.contingencyPercent)) / 100;
  const contingencyMonthly = subtotalMonthly * contingencyRate;
  const monthlyTotal = subtotalMonthly + contingencyMonthly;
  const yearlyTotal = monthlyTotal * MONTHS_PER_YEAR;

  const items = mapped.map(({ monthlyTotal: itemTotal, sharePercent: _sp, ...rest }) => ({
    ...rest,
    monthlyTotal: itemTotal,
    sharePercent: safeDivide(itemTotal * 100, subtotalMonthly),
  }));

  return {
    items,
    fixedMonthlyTotal,
    variableMonthlyTotal,
    subtotalMonthly,
    contingencyMonthly,
    monthlyTotal,
    yearlyTotal,
  };
}
