import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi kết nối dữ liệu.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060f1a] text-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0c1a2a] border border-[#1d324a] rounded-2xl p-6 text-center shadow-2xl">
            <h1 className="text-xl font-bold text-white mb-2">Không thể tải dữ liệu trò chơi</h1>
            <p className="text-sm text-slate-300 mb-5">
              Vui lòng kiểm tra kết nối mạng hoặc thử tải lại trang.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#34d399] to-[#60a5fa] text-slate-950 font-bold text-sm cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
