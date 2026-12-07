import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ScrollToTop from '@/components/ScrollToTop'
import Layout from '@/components/Layout'
import AdminLayout from '@/components/AdminLayout'
import HomePage from '@/pages/HomePage'
import GameDetailPage from '@/pages/GameDetailPage'
import PrivacyPage from '@/pages/PrivacyPage'
import TermsPage from '@/pages/TermsPage'
import DemoPage from '@/pages/DemoPage'
import CustomizePage from '@/pages/CustomizePage'
import OrderConfirmationPage from '@/pages/OrderConfirmationPage'
import GiftPlayPage from '@/pages/GiftPlayPage'
import BuyerManagePage from '@/pages/BuyerManagePage'
import NotFoundPage from '@/pages/NotFoundPage'
import AdminLoginPage from '@/pages/admin/AdminLoginPage'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import AdminOrders from '@/pages/admin/AdminOrders'
import AdminOrderDetail from '@/pages/admin/AdminOrderDetail'
import AdminTemplates from '@/pages/admin/AdminTemplates'
import AdminAuditLog from '@/pages/admin/AdminAuditLog'

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="game/:slug" element={<GameDetailPage />} />
          <Route path="demo/:slug" element={<DemoPage />} />
          <Route path="customize/:slug" element={<CustomizePage />} />
          <Route path="order/:orderNumber" element={<OrderConfirmationPage />} />
          <Route path="gift/:publicSlug" element={<GiftPlayPage />} />
          <Route path="my-gift/:buyerToken" element={<BuyerManagePage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="admin/login" element={<AdminLoginPage />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="pedidos" element={<AdminOrders />} />
          <Route path="pedidos/:id" element={<AdminOrderDetail />} />
          <Route path="plantillas" element={<AdminTemplates />} />
          <Route path="auditoria" element={<AdminAuditLog />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
