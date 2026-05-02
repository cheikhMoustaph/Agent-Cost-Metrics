import { useState, useRef, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/Hero";
import { Calculator } from "@/components/Calculator";
import { Results } from "@/components/Results";
import { Suggestions } from "@/components/Suggestions";
import { ModelTable } from "@/components/ModelTable";
import { Presets } from "@/components/Presets";
import { Waitlist } from "@/components/Waitlist";
import { Footer } from "@/components/Footer";

import { defaultInputs, calculateCosts, CalculatorInputs } from "@/lib/calculations";
import { presets, Preset } from "@/lib/presets";
import { decodeInputsFromSearch, encodeInputsToSearch } from "@/lib/url-state";

const queryClient = new QueryClient();

function Home() {
  const [inputs, setInputs] = useState<CalculatorInputs>(() => {
    // Initialise from URL on first render
    return decodeInputsFromSearch(window.location.search);
  });
  const [activePresetId, setActivePresetId] = useState<string | undefined>();
  const calculatorRef = useRef<HTMLDivElement>(null);

  // Keep URL in sync whenever inputs change
  useEffect(() => {
    const search = encodeInputsToSearch(inputs);
    const newUrl = search
      ? `${window.location.pathname}?${search}`
      : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, [inputs]);

  const results = calculateCosts(inputs);

  const handleCalculateClick = () => {
    calculatorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleExampleClick = () => {
    const researchPreset = presets.find(p => p.id === 'research');
    if (researchPreset) {
      setInputs(researchPreset.inputs);
      setActivePresetId(researchPreset.id);
      setTimeout(() => calculatorRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const handlePresetSelect = (preset: Preset) => {
    setInputs(preset.inputs);
    setActivePresetId(preset.id);
  };

  const handleInputsChange = (newInputs: CalculatorInputs) => {
    setInputs(newInputs);
    setActivePresetId(undefined);
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col font-sans selection:bg-primary/30">
      <Navbar />

      <main className="flex-1">
        <Hero
          onCalculateClick={handleCalculateClick}
          onExampleClick={handleExampleClick}
        />

        <div
          id="calculator"
          ref={calculatorRef}
          className="container mx-auto px-4 max-w-6xl pb-24 scroll-mt-20"
        >
          {/* Presets row */}
          <div className="mb-6">
            <Presets onSelect={handlePresetSelect} activePresetId={activePresetId} />
          </div>

          {/* Main calculator grid — stacks on mobile, side-by-side on lg */}
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left: inputs */}
            <div className="lg:col-span-5 xl:col-span-4">
              <div className="lg:sticky lg:top-24">
                <Calculator inputs={inputs} onChange={handleInputsChange} />
                <p className="text-xs text-muted-foreground/60 mt-3 text-center leading-relaxed px-2">
                  Pricing is approximate. Verify with each provider before production use.
                </p>
              </div>
            </div>

            {/* Right: results */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              <Results results={results} inputs={inputs} />
              <Suggestions inputs={inputs} results={results} />
              <div id="model-comparison">
                <ModelTable inputs={inputs} />
              </div>
            </div>
          </div>
        </div>

        <section id="waitlist" className="container mx-auto px-4 max-w-6xl pb-24">
          <Waitlist />
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
