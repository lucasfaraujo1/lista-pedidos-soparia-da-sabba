import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/auth/AuthProvider';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { RequestPage } from '@/pages/public/RequestPage';
import { SuccessPage } from '@/pages/public/SuccessPage';
import { LoginPage } from '@/pages/admin/LoginPage';
import { DashboardPage } from '@/pages/admin/DashboardPage';
import { ConsolidationPage } from '@/pages/admin/ConsolidationPage';
import { AnalyticsPage } from '@/pages/admin/AnalyticsPage';
import { HistoryPage } from '@/pages/admin/HistoryPage';
import { CatalogPage } from '@/pages/admin/CatalogPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Área Pública (link único, sem login) */}
          <Route path="/" element={<RequestPage />} />
          <Route path="/enviado" element={<SuccessPage />} />

          {/* Autenticação Administrativa */}
          <Route path="/admin/login" element={<LoginPage />} />

          {/* Painel Administrativo Protegido */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="consolidacao" element={<ConsolidationPage />} />
              <Route path="relatorios" element={<AnalyticsPage />} />
              <Route path="historico" element={<HistoryPage />} />
              <Route path="cadastros" element={<CatalogPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
