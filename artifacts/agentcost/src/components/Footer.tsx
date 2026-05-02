import { Calculator } from 'lucide-react';

export function Footer() {
  return (
    <footer className="py-12 border-t border-border/50 bg-background/50">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 font-bold text-lg text-foreground">
            <div className="bg-primary p-1.5 rounded-md">
              <Calculator className="w-4 h-4 text-primary-foreground" />
            </div>
            AgentCost.io
          </div>
          
          <div className="text-sm text-muted-foreground text-center md:text-left">
            <p>Free AI agent cost calculator • Built for developers shipping LLM agents</p>
          </div>
        </div>
        
        <div className="mt-8 text-xs text-muted-foreground/60 text-center max-w-2xl mx-auto leading-relaxed">
          Disclaimer: Pricing is approximate and should be verified with each provider before production use. 
          Token counting methods vary by provider. Cost estimates do not include taxes, network egress fees, 
          or potential volume discounts.
        </div>
      </div>
    </footer>
  );
}
