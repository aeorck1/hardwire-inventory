import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { StoreProvider } from "./data/store";
import { Shell } from "./components/Shell";
import { Catalog } from "./pages/Catalog";
import { Ledger } from "./pages/Ledger";
import { Inbound } from "./pages/Inbound";
import { BinMap } from "./pages/BinMap";
import { Rma, Settings, Suppliers } from "./pages/Management";

export function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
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
  );
}
