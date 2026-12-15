import { createHashRouter, RouterProvider, Outlet, NavLink, Navigate } from 'react-router-dom';
import { ChefHat, CalendarDays, Calculator, BarChart3 } from 'lucide-react';
import PlannerPage from './features/meal-planner/ui/pages/PlannerPage';
import RecipePage from './pages/RecipePage';
import InventoryPage from './pages/InventoryPage';
import AnalysisPage from './features/meal-planner/ui/pages/AnalysisPage';
import './App.css';

function Layout() {
  return (
    <div className="app-container">
      <nav className="tab-nav" aria-label="주 메뉴">
        <NavLink to="/recipes">
          <ChefHat size={20} strokeWidth={2.5} />
          <span>레시피 관리</span>
        </NavLink>
        <NavLink to="/planner">
          <CalendarDays size={20} strokeWidth={2.5} />
          <span>식단</span>
        </NavLink>
        <NavLink to="/analysis">
          <BarChart3 size={20} strokeWidth={2.5} />
          <span>분석</span>
        </NavLink>
        <NavLink to="/inventory">
          <Calculator size={20} strokeWidth={2.5} />
          <span>식재료 사전</span>
        </NavLink>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

const router = createHashRouter([{
  element: <Layout />,
  children: [
    { index: true, element: <Navigate to="/planner" replace /> },
    { path: 'planner', element: <PlannerPage /> },
    { path: 'recipes', element: <RecipePage /> },
    { path: 'inventory', element: <InventoryPage /> },
    { path: 'analysis', element: <AnalysisPage /> }
  ]
}]);

export default function App() {
  return <RouterProvider router={router} />;
}
