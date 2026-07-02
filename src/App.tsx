import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './components/Home';
import ChooseTest from './components/ChooseTest';
import RunPage from './components/RunPage';
import StatsDashboard from './components/StatsDashboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/choisir/:mode" element={<ChooseTest />} />
      <Route path="/run/:mode/:test" element={<RunPage />} />
      <Route path="/stats" element={<StatsDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
