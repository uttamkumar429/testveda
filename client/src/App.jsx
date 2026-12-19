import { Toaster } from "sonner";

import ErrorBoundary from "./components/common/ErrorBoundary";
import AppRoutes from "./routes/AppRoutes";
import { TOAST_CONFIG } from "./lib/toast/toastConfig";

import "./styles/toast.css";

function App() {
  return (
    <ErrorBoundary>
      <Toaster {...TOAST_CONFIG} />
      <AppRoutes />
    </ErrorBoundary>
  );
}

export default App;