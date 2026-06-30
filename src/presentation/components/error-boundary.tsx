'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw, Sparkles } from 'lucide-react';
import { GlassCard } from './glass/glass-card';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled exception:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-foreground flex items-center justify-center p-6 text-left">
          <GlassCard className="p-8 max-w-md w-full space-y-6 border border-rose-500/20 shadow-xl shadow-rose-500/5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-500 animate-pulse">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-rose-500 uppercase tracking-widest">System Fault Intercepted</h3>
                <p className="text-[8px] text-muted-foreground uppercase tracking-wider">React layout error boundary fallback</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground leading-relaxed">
                An unhandled rendering fault occurred inside this component branch. LastMinute AI has isolated the runtime error to prevent a total app crash.
              </p>

              <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl font-mono text-[9px] text-rose-400 break-all leading-normal max-h-24 overflow-y-auto">
                {this.state.error?.toString()}
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-black/5 dark:border-white/5 pt-4">
              <span className="text-[8px] text-muted-foreground uppercase tracking-widest flex items-center gap-1 font-bold">
                <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse-slow" />
                Resilience Engine
              </span>

              <button
                onClick={this.handleReset}
                className="px-3.5 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Application</span>
              </button>
            </div>
          </GlassCard>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
