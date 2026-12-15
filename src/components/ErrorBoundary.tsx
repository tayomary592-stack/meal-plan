import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        readable = `Could not complete ${parsed.operationType || 'data'} action: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E3ECE5] text-[#0F1F17] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-8 text-center shadow-sm">
            <h1 className="font-display text-2xl font-semibold text-[#0F1F17] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#46594E] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors"
            >
              Reload MealMate
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
