import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  History,
  LogOut,
  Package,
  ShoppingCart,
  Store,
  ExternalLink,
} from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { useAuth } from '@/auth/AuthProvider';
import { APP_NAME } from '@/lib/env';

const NAV_ITEMS = [
  { to: '/admin', label: 'Pedidos', icon: ClipboardList, end: true },
  { to: '/admin/consolidacao', label: 'Lista', icon: ShoppingCart, end: false },
  { to: '/admin/relatorios', label: 'Dados', icon: BarChart3, end: false },
  { to: '/admin/historico', label: 'Histórico', icon: History, end: false },
  { to: '/admin/cadastros', label: 'Cadastros', icon: Package, end: false },
];

export function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-20 md:pb-8">
      <DemoBanner />

      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm leading-tight font-bold text-stone-900">
                {APP_NAME}
              </p>
              <p className="text-xs text-stone-500">Painel administrativo</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-brand-50 text-brand-800'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NavLink
              to="/"
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-50 sm:inline-flex"
              title="Abrir link público de solicitações"
            >
              Link público
              <ExternalLink className="h-3 w-3" />
            </NavLink>

            <div className="hidden text-right lg:block">
              <p className="text-xs font-semibold text-stone-800">
                {admin?.nome}
              </p>
              <p className="text-[11px] text-stone-500">{admin?.email}</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5">
        <Outlet />
      </main>

      {/* Navegação inferior no mobile */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-200 bg-white md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                    isActive ? 'text-brand-700' : 'text-stone-500'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
