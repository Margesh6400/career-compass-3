import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mb-6 text-red-600">
            <AlertCircle size={40} />
          </div>
          <h1 className="text-3xl font-black text-dark dark:text-white mb-4">Something went wrong</h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-8 font-medium">
            We encountered an unexpected error. Don't worry, your progress is safe.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3 rounded-2xl font-bold transition-all active:scale-[0.98] shadow-lg shadow-primary/25"
          >
            <RefreshCw size={20} />
            Try Again
          </button>
          
          {import.meta.env.DEV && (
            <div className="mt-12 p-4 bg-gray-100 dark:bg-gray-800 rounded-xl text-left font-mono text-xs overflow-auto max-w-full">
              {this.state.error?.toString()}
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
