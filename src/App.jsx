import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Setup from './pages/Setup.jsx';
import Host from './pages/Host.jsx';
import Display from './pages/Display.jsx';

export function openDisplay() {
  window.open('/display', 'human-or-ai-display', 'popup,width=1280,height=800');
}

function TopBar() {
  return (
    <header className="topbar">
      <NavLink to="/" className="brand">
        <span className="prompt">~/devys</span> human-or-ai
      </NavLink>
      <nav>
        <NavLink to="/setup">setup</NavLink>
        <NavLink to="/host">host</NavLink>
        <button className="link" onClick={openDisplay}>open display ↗</button>
      </nav>
    </header>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isDisplay = pathname.startsWith('/display');
  return (
    <>
      {!isDisplay && <TopBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/host" element={<Host />} />
        <Route path="/display" element={<Display />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}
