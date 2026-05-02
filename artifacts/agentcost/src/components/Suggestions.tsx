import { CalculationResults, CalculatorInputs } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb, AlertTriangle, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SuggestionsProps {
  inputs: CalculatorInputs;
  results: CalculationResults;
}

export function Suggestions({ inputs, results }: SuggestionsProps) {
  const suggestions = [];

  if (results.outputCost > results.inputCost * 2) {
    suggestions.push({
      id: 'reduce-output',
      icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
      title: "High Output Token Ratio",
      description: "Your output costs are significantly higher than input. Consider prompting the model to be more concise or using a summarization step.",
      type: 'warning'
    });
  }

  if (results.inputCost > 100) {
    suggestions.push({
      id: 'trim-context',
      icon: <Zap className="h-4 w-4 text-primary" />,
      title: "Heavy Input Costs",
      description: "Input token costs exceed $100/mo. Implement context window trimming, semantic caching, or more aggressive retrieval filtering (RAG).",
      type: 'info'
    });
  }

  if (results.monthlyCost > 500) {
    suggestions.push({
      id: 'budget-alerts',
      icon: <AlertTriangle className="h-4 w-4 text-destructive" />,
      title: "High Monthly Budget",
      description: "Consider setting up hard budget limits with your providers and implementing semantic routing to send easier queries to cheaper models.",
      type: 'critical'
    });
  }

  if (['gpt-4o', 'claude-3-5-sonnet'].includes(inputs.modelId)) {
    suggestions.push({
      id: 'cheaper-models',
      icon: <Lightbulb className="h-4 w-4 text-blue-400" />,
      title: "Premium Model Selected",
      description: "You are using a flagship model. Try benchmarking against GPT-4o mini, Claude 3 Haiku, or Gemini Flash—many agent tasks don't require maximum reasoning capability.",
      type: 'info'
    });
  }

  if (inputs.stepsPerRun > 8) {
    suggestions.push({
      id: 'reduce-loops',
      icon: <Zap className="h-4 w-4 text-amber-500" />,
      title: "Deep Agent Loops",
      description: `Your agent runs ${inputs.stepsPerRun} steps per loop. Consider combining tools or adding stricter stop conditions to prevent runaway token usage.`,
      type: 'warning'
    });
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-medium flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-primary" />
          Optimization Suggestions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <AnimatePresence>
            {suggestions.map((suggestion) => (
              <motion.div 
                key={suggestion.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex gap-3 items-start p-3 rounded-lg bg-background/50 border border-border/50"
              >
                <div className="mt-0.5 p-1.5 rounded-full bg-background">
                  {suggestion.icon}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">{suggestion.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    {suggestion.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}
