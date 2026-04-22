import { useUiStore } from '../../stores/ui-store';
import { Card } from '../ui/card';

type DebugPanelProps = {
  title: string;
  payload?: unknown;
  response?: unknown;
};

export function DebugPanel({ title, payload, response }: DebugPanelProps) {
  const showDebugPanel = useUiStore((state) => state.showDebugPanel);

  if (!showDebugPanel) {
    return null;
  }

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="mt-1 text-sm text-muted">Raw request and response payloads for backend inspection.</p>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Request payload</p>
          <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100">
            {JSON.stringify(payload ?? null, null, 2)}
          </pre>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Response payload</p>
          <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100">
            {JSON.stringify(response ?? null, null, 2)}
          </pre>
        </div>
      </div>
    </Card>
  );
}
