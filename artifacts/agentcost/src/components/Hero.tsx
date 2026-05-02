import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowRight, Github } from 'lucide-react';

interface HeroProps {
  onCalculateClick: () => void;
  onExampleClick: () => void;
}

export function Hero({ onCalculateClick, onExampleClick }: HeroProps) {
  return (
    <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 px-4 text-center overflow-hidden">
      {/* Radial glow behind headline */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="w-[600px] h-[400px] rounded-full bg-primary/10 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="relative z-10 max-w-4xl mx-auto"
      >
        <div className="inline-flex items-center gap-2 mb-7 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold tracking-wide uppercase">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
          Free Developer Tool
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-[1.1]">
          Calculate how much your AI agent will cost{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-primary to-blue-400">
            before it burns your budget.
          </span>
        </h1>

        <p className="text-base md:text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
          Estimate monthly LLM, tool call, memory, and workflow costs for AI agents built with
          OpenAI, Claude, Gemini, LangChain, CrewAI, AutoGen, n8n, and Zapier.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            size="lg"
            onClick={onCalculateClick}
            className="w-full sm:w-auto font-semibold px-8 gap-2 shadow-lg shadow-primary/25"
            data-testid="button-calculate-hero"
          >
            Calculate Agent Cost
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={onExampleClick}
            className="w-full sm:w-auto font-semibold px-8"
            data-testid="button-example-hero"
          >
            View Example
          </Button>
          <a
            href="https://github.com/n1byn1kt/agentcost"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid="link-github-hero"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
        </div>

        <p className="mt-8 text-xs text-muted-foreground/60">
          No signup. No tracking. Runs entirely in your browser.
        </p>
      </motion.div>
    </section>
  );
}
