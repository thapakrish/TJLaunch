import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { SessionCreate } from './pages/SessionCreate';
import { SessionList } from './pages/SessionList';
import { SessionDetail } from './pages/SessionDetail';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/sessions" element={<SessionList />} />
        <Route path="/sessions/new" element={<SessionCreate />} />
        <Route path="/sessions/:sessionId" element={<SessionDetail />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
