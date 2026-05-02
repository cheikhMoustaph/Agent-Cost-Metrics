import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Bell } from 'lucide-react';

export function Waitlist() {
  const [email, setEmail] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (localStorage.getItem('agentcost_waitlist')) {
      setIsJoined(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;

    // Simulate joining
    localStorage.setItem('agentcost_waitlist', 'true');
    setIsJoined(true);
    toast({
      title: "You're on the waitlist!",
      description: "We'll notify you when AgentCost Monitor is ready.",
    });
  };

  return (
    <Card className="bg-gradient-to-br from-primary/10 via-background to-background border-primary/20 overflow-hidden relative">
      <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
        <Bell className="w-48 h-48" />
      </div>
      <CardContent className="p-8 md:p-12 relative z-10">
        <div className="max-w-2xl">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4 text-foreground">
            Want live cost monitoring for your AI agents?
          </h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Join the waitlist for AgentCost Monitor: usage tracking, budget alerts, per-agent cost breakdowns, and anomaly detection. Catch runaway loops before they cost you thousands.
          </p>
          
          {isJoined ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 font-medium">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              You're on the waitlist.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
              <Input 
                type="email" 
                placeholder="developer@company.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="max-w-xs bg-background/80"
                required
                data-testid="input-waitlist-email"
              />
              <Button type="submit" data-testid="button-waitlist-submit">
                Join Waitlist
              </Button>
            </form>
          )}
          
          <div className="mt-6 text-sm text-muted-foreground">
            <a href="mailto:hello@agentcost.io" className="hover:text-primary transition-colors underline underline-offset-4 decoration-muted hover:decoration-primary">
              Contact for early access
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
