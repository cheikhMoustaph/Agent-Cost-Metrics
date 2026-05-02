import { presets, Preset } from '@/lib/presets';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface PresetsProps {
  onSelect: (preset: Preset) => void;
  activePresetId?: string;
}

export function Presets({ onSelect, activePresetId }: PresetsProps) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-medium">Quick Presets</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.id}
              variant={activePresetId === preset.id ? "default" : "outline"}
              size="sm"
              onClick={() => onSelect(preset)}
              className="text-xs"
              data-testid={`preset-${preset.id}`}
            >
              {preset.name}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
