# 05 — Financial Formulas & Calculation Methodology

All financial logic resides in `artifacts/agentcost/src/lib/finops/`. Internal calculations preserve full floating-point / integer-scaled precision; rounding occurs only at display or export boundaries.

---

## 1. Precision & Guard Helpers (`decimal.ts`)

- **Token Cost:** `cost = (tokens × round(pricePer1M × 10⁶)) / 10¹²` (falls back to `(tokens × pricePer1M) / 10⁶` for extreme magnitudes).
- **Kahan Compensated Summation:** Used for multi-component totals to minimize binary float drift (`0.1 + 0.2 = 0.3`).
- **Safe Division:** `safeDivide(num, den, fallback = 0)` returns `fallback` when `den === 0` or result is non-finite.

---

## 2. Module A — AI Model Cost Calculator (`model-calculator.ts`)

### Zero Double-Counting Token Rules
```text
billableCachedInput   = min(cachedInputTokens, inputTokens)
billableUncachedInput = max(0, inputTokens - billableCachedInput)

If reasoningIncludedInOutput == true:
  billableReasoning   = min(reasoningTokens, outputTokens)
  billableOutput      = max(0, outputTokens - billableReasoning)
Else:
  billableReasoning   = reasoningTokens
  billableOutput      = outputTokens
```

### Rate Selection Order
1. If `customOverride.enabled`, use user override rates.
2. Otherwise, check long-context tier: if `max(contextSize, inputTokens) >= model.longContextThreshold`, apply `longContext*Price`.
3. Apply Batch discount multiplier `(1 - batchDiscountPercent / 100)` when `useBatchPricing && model.batchSupported`.
4. Apply DeepSeek off-peak blend multiplier `(1 - (offPeakTrafficPercent / 100) × (offPeakDiscountPercent / 100))`.

### Cost & Annualization (Fixed vs. Variable Separation)
```text
costPerReqVar = tokenCost(uncachedIn, r_in)
              + tokenCost(cachedIn, r_cached)
              + tokenCost(cacheWrite, r_write)
              + tokenCost(output, r_out)
              + tokenCost(reasoning, r_reason)

monthlyRequests = volumeMode === 'monthly' ? inputMonthly : inputDaily × 30
dailyRequests   = volumeMode === 'daily'   ? inputDaily   : inputMonthly / 30
yearlyRequests  = dailyRequests × 365

monthlyTotal    = (costPerReqVar × monthlyRequests) + fixedMonthlyCost
dailyCost       = (costPerReqVar × dailyRequests)   + (fixedMonthlyCost / 30)
yearlyCost      = (costPerReqVar × yearlyRequests)  + (fixedMonthlyCost × 12)
```
*(Fixed monthly costs multiply strictly by 12 months, correcting the original repo's `× 365/30` bug.)*

---

## 3. Module C — AI Agent Calculator (`agent-calculator.ts`)

```text
retryMultiplier       = 1 + (retryRatePercent / 100)
baseRunInputTokens    = n × baseIn + growth × n × (n - 1) / 2   (exact arithmetic sum)
inputTokensPerTask    = baseRunInputTokens × retryMultiplier
outputTokensPerTask   = outputPerCall × n × retryMultiplier
effectiveToolCalls    = toolCallsPerTask × retryMultiplier

monthlyMemoryCost     = (tasks × memRetrievals × retryMultiplier × costPerRetrieval) + fixedMemoryMonthly
monthlyOrchestration  = (varSubtotal × orchPercent/100) + fixedOrchMonthly
monthlyHumanReview    = tasks × (reviewRate/100) × (reviewMinutes / 60) × hourlyRate
```

---

## 4. Module D — Automation Workflow (`workflow-calculator.ts`)

For each enabled step:
```text
effectiveExec = monthlyRuns × executionsPerRun × (1 + retryRatePercent / 100)
stepCost      = effectiveExec × (unitCostUsd + aiCostPerCall)
```
Total: `monthlyTotal = platformBaseMonthlyFee + Σ(stepCost)`.

---

## 5. Module E — Infrastructure (`infra-calculator.ts`)

```text
itemTotal        = fixedMonthlyUsd + (unitPriceUsd × monthlyUnits)   [if enabled]
subtotalMonthly  = Σ(itemTotal)
contingency      = subtotalMonthly × (contingencyPercent / 100)
monthlyTotal     = subtotalMonthly + contingency
yearlyTotal      = monthlyTotal × 12
```

---

## 6. Module F — SaaS Unit Economics (`saas-calculator.ts`)

```text
ARPU                          = subscriptionPrice + usageRevenue
totalMRR                      = customers × ARPU
variableCostPerCustomer       = aiCost + varInfra + support + (ARPU × paymentFeePercent/100)
contributionMarginPerCustomer = ARPU - variableCostPerCustomer
grossProfitMonthly            = totalMRR - (customers × variableCostPerCustomer + fixedInfra)
grossMarginPercent            = totalMRR > 0 ? (grossProfitMonthly / totalMRR) × 100 : null
operatingProfitMonthly        = grossProfitMonthly - fixedOpex
breakEvenCustomers            = contributionMarginPerCustomer > 0
                                ? ceil((fixedInfra + fixedOpex) / contributionMarginPerCustomer)
                                : null   (never Infinity or NaN!)
```

---

## 7. Module G — Agency Pricing Simulator (`agency-calculator.ts`)

Explicitly separates **Gross Margin** from **Markup**:
```text
Target Gross Margin (m):  Price = Cost ÷ (1 - m)     [clamped at m ≤ 0.99]
  Example: 50% margin on $1,000 cost → $2,000 price (100% markup)

Target Markup (k):        Price = Cost × (1 + k)
  Example: 50% markup on $1,000 cost → $1,500 price (33.33% margin)
```

---

## 8. Module H — Budget Planner (`budget-planner.ts`)

For month `m ∈ [1, horizonMonths]`:
```text
growthFactor(m) = (1 + monthlyGrowthRatePercent / 100)^(m - 1)
expected(m)     = baseVar × growthFactor(m) + baseFix
bestCase(m)     = baseVar × growthFactor(m) × bestMult + baseFix
worstCase(m)    = baseVar × growthFactor(m) × worstMult + baseFix
```
Breach detection flags the first month `m` where `expected(m) > threshold` or `worstCase(m) > threshold`.
