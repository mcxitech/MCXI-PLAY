import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from '@/components/Layout'
import HomePage from '@/pages/HomePage'
import GameDetailPage from '@/pages/GameDetailPage'
import PrivacyPage from '@/pages/PrivacyPage'
import TermsPage from '@/pages/TermsPage'
import DemoPage from '@/pages/DemoPage'
import CustomizePage from '@/pages/CustomizePage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="juego/:slug" element={<GameDetailPage />} />
          <Route path="demo/:slug" element={<DemoPage />} />
          <Route path="personalizar/:slug" element={<CustomizePage />} />
          <Route path="privacidad" element={<PrivacyPage />} />
          <Route path="condiciones" element={<TermsPage />} />
          <Route
            path="*"
            element={
              <div className="max-w-4xl mx-auto px-4 py-20 text-center">
                <h1 className="text-3xl font-bold text-white mb-4">Página no encontrada</h1>
                <a href="/" className="text-purple-400 hover:text-purple-300 underline">
                  Volver al inicio
                </a>
              </div>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
