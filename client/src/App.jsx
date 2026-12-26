import { Toaster } from "sonner";

import ErrorBoundary from "./components/common/ErrorBoundary";
import InstallAppBanner from "./components/common/InstallAppBanner";
import AppRoutes from "./routes/AppRoutes";
import { TOAST_CONFIG } from "./lib/toast/toastConfig";

import "./styles/toast.css";

function App() {
  return (
    <ErrorBoundary>
      <Toaster {...TOAST_CONFIG} />
      <AppRoutes />
      <InstallAppBanner />
    </ErrorBoundary>
  );
}

export default App;
