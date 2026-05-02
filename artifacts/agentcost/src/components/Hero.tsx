import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface HeroProps {
  onCalculateClick: () => void;
  onExampleClick: () => void;
}

export function Hero({ onCalculateClick, onExampleClick }: HeroProps) {
  return (
    <section className="pt-24 pb-16 md:pt-32 md:pb-24 px-4 text-center max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="inline-block mb-6 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
          Free Developer Tool
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-tight">
          Calculate how much your AI agent will cost <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">before it burns your budget.</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
          Estimate monthly LLM, tool call, memory, and workflow costs for AI agents built with OpenAI, Claude, Gemini, LangChain, CrewAI, AutoGen, n8n, and Zapier.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" onClick={onCalculateClick} className="w-full sm:w-auto font-semibold px-8" data-testid="button-calculate-hero">
            Calculate Agent Cost
          </Button>
          <Button size="lg" variant="outline" onClick={onExampleClick} className="w-full sm:w-auto font-semibold px-8" data-testid="button-example-hero">
            View Example
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
