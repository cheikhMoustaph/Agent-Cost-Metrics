import { Calculator, Github, Twitter } from 'lucide-react';

export function Footer() {
  return (
    <footer className="py-12 border-t border-border/50 bg-background/50">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 font-bold text-lg text-foreground mb-1">
              <div className="bg-primary p-1.5 rounded-md">
                <Calculator className="w-4 h-4 text-primary-foreground" />
              </div>
              AgentCost.io
            </div>
            <p className="text-xs text-muted-foreground">
              Free AI agent cost calculator &middot; Built for developers shipping LLM agents
            </p>
          </div>

          <div className="flex items-center gap-4 text-muted-foreground">
            <a
              href="https://github.com/n1byn1kt/agentcost"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm hover:text-foreground transition-colors"
              data-testid="link-github-footer"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
            <a
              href="https://twitter.com/agentcostio"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm hover:text-foreground transition-colors"
              data-testid="link-twitter-footer"
            >
              <Twitter className="h-4 w-4" />
              Twitter
            </a>
            <a
              href="mailto:hello@agentcost.io"
              className="text-sm hover:text-foreground transition-colors"
              data-testid="link-contact-footer"
            >
              Contact
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/30 text-xs text-muted-foreground/50 leading-relaxed max-w-3xl">
          Pricing is approximate and should be verified with each provider before production use.
          Token pricing varies by provider, model version, and volume tier. Estimates do not include
          network egress, taxes, or potential volume discounts. This tool is provided free of charge
          with no guarantees of accuracy.
        </div>
      </div>
    </footer>
  );
}
