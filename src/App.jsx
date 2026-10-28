import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { StoreProvider } from "./data/store";
import { AuthProvider, useAuth } from "./data/auth";
import { Shell } from "./components/Shell";
import { Login } from "./pages/Login";
import { Catalog } from "./pages/Catalog";
import { Ledger } from "./pages/Ledger";
import { Inbound } from "./pages/Inbound";
import { BinMap } from "./pages/BinMap";
import { Rma, Settings, Suppliers } from "./pages/Management";

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route path="login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <Shell />
                </RequireAuth>
              }
            >
              <Route index element={<Navigate to="/catalog" replace />} />
              <Route path="catalog" element={<Catalog />} />
              <Route path="ledger/:sku?" element={<Ledger />} />
              <Route path="inbound" element={<Inbound />} />
              <Route path="bins" element={<BinMap />} />
              <Route path="suppliers" element={<Suppliers />} />
              <Route path="rma" element={<Rma />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/catalog" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}
