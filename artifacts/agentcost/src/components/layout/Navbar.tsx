import { Calculator } from 'lucide-react';
import { motion } from 'framer-motion';

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-6xl">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 font-bold text-xl text-foreground"
        >
          <div className="bg-primary p-1.5 rounded-md">
            <Calculator className="w-5 h-5 text-primary-foreground" />
          </div>
          AgentCost.io
        </motion.div>
        
        <div className="hidden sm:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <a href="#" className="hover:text-foreground transition-colors">Calculator</a>
          <a href="#" className="hover:text-foreground transition-colors">Waitlist</a>
        </div>
      </div>
    </nav>
  );
}
