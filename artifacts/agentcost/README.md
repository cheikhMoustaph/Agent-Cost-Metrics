# AgentCost.io — Free AI Agent Cost Calculator

A free, open-source web app for estimating the monthly cost of running AI agents before deployment.

Built for developers who want to budget LLM usage, tool calls, memory, and workflow automation costs **before** shipping to production.

**[Try it live at agentcost.io](https://agentcost.io)**

---

## Features

- **Real-time calculation** — costs update instantly as you change inputs
- **6 LLM models** — GPT-4o mini, GPT-4o, Claude 3.5 Sonnet, Claude 3 Haiku, Gemini 1.5 Flash, Gemini 1.5 Pro
- **Full cost breakdown** — input tokens, output tokens, tool/API calls, workflow automation, vector memory
- **Model comparison table** — see all 6 models side by side with your current inputs
- **5 presets** — Customer Support, Research, Sales, Coding, and Internal Workflow agents
- **Optimization suggestions** — rule-based tips based on your cost structure
- **Copy & Share** — copy a full formatted estimate or share a one-liner
- **No signup, no tracking, no server** — runs 100% in your browser
- **Mobile responsive** — works on any screen size

---

## Tech Stack

- **Framework**: React + Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **Animations**: Framer Motion
- **Routing**: Wouter
- **Fonts**: Inter + JetBrains Mono (Google Fonts)

---

## How to Run

```bash
# Clone the repo
git clone https://github.com/n1byn1kt/agentcost
cd agentcost

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Calculation Logic

All calculations are performed client-side in `src/lib/calculations.ts`.

```
dailyRuns            = users × runsPerUserPerDay
monthlyRuns          = dailyRuns × 30
yearlyRuns           = dailyRuns × 365

tokensPerRunInput    = stepsPerRun × inputTokensPerStep
tokensPerRunOutput   = stepsPerRun × outputTokensPerStep

monthlyInputTokens   = monthlyRuns × tokensPerRunInput
monthlyOutputTokens  = monthlyRuns × tokensPerRunOutput

inputCost            = (monthlyInputTokens  / 1,000,000) × model.inputPrice
outputCost           = (monthlyOutputTokens / 1,000,000) × model.outputPrice
toolCost             = monthlyRuns × toolCostPerRun
workflowCost         = monthlyRuns × workflowCostPerRun
memoryCost           = memoryCostPerMonth

monthlyCost          = inputCost + outputCost + toolCost + workflowCost + memoryCost
dailyCost            = monthlyCost / 30
yearlyCost           = dailyCost × 365
costPerRun           = monthlyCost / monthlyRuns
costPerUserPerMonth  = monthlyCost / users
```

Division by zero is handled safely throughout.

---

## Model Pricing Reference

| Model              | Input ($/1M tokens) | Output ($/1M tokens) |
|--------------------|--------------------:|---------------------:|
| GPT-4o mini        | $0.150              | $0.60                |
| GPT-4o             | $2.500              | $10.00               |
| Claude 3.5 Sonnet  | $3.000              | $15.00               |
| Claude 3 Haiku     | $0.250              | $1.25                |
| Gemini 1.5 Flash   | $0.075              | $0.30                |
| Gemini 1.5 Pro     | $1.250              | $5.00                |

Prices are approximate. Always verify with the official provider documentation before making production decisions.

---

## Disclaimer

Pricing shown is approximate and may not reflect current provider rates, volume discounts, taxes, or network costs. This tool is intended for planning and estimation purposes only. Always verify pricing directly with OpenAI, Anthropic, Google, and other providers before production deployment.

---

## Future Roadmap

- [ ] Live OpenAI usage import
- [ ] Claude and Gemini billing import
- [ ] Per-agent cost monitoring dashboard
- [ ] Budget alert webhooks
- [ ] Cost anomaly detection
- [ ] Team dashboards
- [ ] API access for CI/CD cost gates
- [ ] Export to CSV / PDF

---

## Contributing

Pull requests welcome. Open an issue first to discuss what you'd like to change.

## License

MIT
