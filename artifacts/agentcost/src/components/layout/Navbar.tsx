import { Calculator } from 'lucide-react';

export function Navbar() {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-6xl">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 font-bold text-xl text-foreground hover:opacity-80 transition-opacity"
          data-testid="nav-logo"
        >
          <div className="bg-primary p-1.5 rounded-md">
            <Calculator className="w-5 h-5 text-primary-foreground" />
          </div>
          AgentCost.io
        </button>

        <div className="hidden sm:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <button onClick={() => scrollTo('calculator')} className="hover:text-foreground transition-colors" data-testid="nav-calculator">
            Calculator
          </button>
          <button onClick={() => scrollTo('model-comparison')} className="hover:text-foreground transition-colors" data-testid="nav-models">
            Models
          </button>
          <button onClick={() => scrollTo('waitlist')} className="hover:text-foreground transition-colors" data-testid="nav-waitlist">
            Waitlist
          </button>
        </div>
      </div>
    </nav>
  );
}
