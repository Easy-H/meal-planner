import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { ChefHat, CalendarDays, Calculator, BarChart3 } from 'lucide-react';
import PlannerPage from './pages/PlannerPage';
import RecipePage from './pages/RecipePage';
import InventoryPage from './pages/InventoryPage';
import AnalysisPage from './pages/AnalysisPage';
import './App.css';

function App() {
  return (
    <HashRouter>
      <div className="app-container">
        <nav className="tab-nav" aria-label="주 메뉴">
          <NavLink to="/recipes">
            <ChefHat size={20} strokeWidth={2.5} />
            <span>레시피 관리</span>
          </NavLink>
          <NavLink to="/planner">
            <CalendarDays size={20} strokeWidth={2.5} />
            <span>식단 생성</span>
          </NavLink>
          <NavLink to="/analysis">
            <BarChart3 size={20} strokeWidth={2.5} />
            <span>식단 분석</span>
          </NavLink>
          <NavLink to="/inventory">
            <Calculator size={20} strokeWidth={2.5} />
            <span>식재료 사전</span>
          </NavLink>
        </nav>
        <main>
          <Routes>
            {/* 기본 경로를 /planner로 리다이렉트 */}
            <Route path="/" element={<Navigate to="/planner" replace />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/recipes" element={<RecipePage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/analysis" element={<AnalysisPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter >
  );
}

export default App;
