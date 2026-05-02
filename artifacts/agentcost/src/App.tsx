import { useState, useRef } from "react";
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

const queryClient = new QueryClient();

function Home() {
  const [inputs, setInputs] = useState<CalculatorInputs>(defaultInputs);
  const [activePresetId, setActivePresetId] = useState<string | undefined>();
  const calculatorRef = useRef<HTMLDivElement>(null);

  const results = calculateCosts(inputs);

  const handleCalculateClick = () => {
    calculatorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleExampleClick = () => {
    const researchPreset = presets.find(p => p.id === 'research');
    if (researchPreset) {
      setInputs(researchPreset.inputs);
      setActivePresetId(researchPreset.id);
      calculatorRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handlePresetSelect = (preset: Preset) => {
    setInputs(preset.inputs);
    setActivePresetId(preset.id);
  };

  const handleInputsChange = (newInputs: CalculatorInputs) => {
    setInputs(newInputs);
    setActivePresetId(undefined); // Clear active preset if user manually changes something
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col font-sans selection:bg-primary/30">
      <Navbar />
      
      <main className="flex-1">
        <Hero 
          onCalculateClick={handleCalculateClick} 
          onExampleClick={handleExampleClick} 
        />
        
        <div ref={calculatorRef} className="container mx-auto px-4 max-w-6xl pb-24 space-y-8 scroll-mt-24">
          <Presets onSelect={handlePresetSelect} activePresetId={activePresetId} />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 xl:col-span-4">
              <div className="sticky top-24">
                <Calculator inputs={inputs} onChange={handleInputsChange} />
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  Pricing is approximate and should be verified with each provider before production use.
                </p>
              </div>
            </div>
            
            <div className="lg:col-span-7 xl:col-span-8 space-y-8">
              <Results results={results} />
              <Suggestions inputs={inputs} results={results} />
              <ModelTable inputs={inputs} />
            </div>
          </div>
        </div>

        <section className="container mx-auto px-4 max-w-6xl pb-24">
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
