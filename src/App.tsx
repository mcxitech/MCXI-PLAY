import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ScrollToTop from '@/components/ScrollToTop'
import Layout from '@/components/Layout'
import AdminLayout from '@/components/AdminLayout'

const HomePage = lazy(() => import('@/pages/HomePage'))
const GameDetailPage = lazy(() => import('@/pages/GameDetailPage'))
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'))
const TermsPage = lazy(() => import('@/pages/TermsPage'))
const DemoPage = lazy(() => import('@/pages/DemoPage'))
const CustomizePage = lazy(() => import('@/pages/CustomizePage'))
const EventBuilderPage = lazy(() => import('@/pages/EventBuilderPage'))
const OrderConfirmationPage = lazy(() => import('@/pages/OrderConfirmationPage'))
const GiftPlayPage = lazy(() => import('@/pages/GiftPlayPage'))
const BuyerManagePage = lazy(() => import('@/pages/BuyerManagePage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const AdminOrders = lazy(() => import('@/pages/admin/AdminOrders'))
const AdminOrderDetail = lazy(() => import('@/pages/admin/AdminOrderDetail'))
const AdminTemplates = lazy(() => import('@/pages/admin/AdminTemplates'))
const AdminAuditLog = lazy(() => import('@/pages/admin/AdminAuditLog'))
const AdminPromotionalGift = lazy(() => import('@/pages/admin/AdminPromotionalGift'))

function PageLoader() {
  return <div className="min-h-svh bg-slate-900 flex items-center justify-center text-purple-200" role="status">Cargando...</div>
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="gift/:publicSlug" element={<GiftPlayPage />} />
          <Route path="regalo/:publicSlug" element={<GiftPlayPage />} />
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="game/:slug" element={<GameDetailPage />} />
            <Route path="demo/:slug" element={<DemoPage />} />
            <Route path="customize/:slug" element={<CustomizePage />} />
            <Route path="crear-evento" element={<EventBuilderPage />} />
            <Route path="order/:orderNumber" element={<OrderConfirmationPage />} />
            <Route path="pedido/:orderNumber" element={<OrderConfirmationPage />} />
            <Route path="my-gift/:buyerToken" element={<BuyerManagePage />} />
            <Route path="mi-regalo/:buyerToken" element={<BuyerManagePage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="privacidad" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="condiciones" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="pedidos" element={<AdminOrders />} />
            <Route path="pedidos/:id" element={<AdminOrderDetail />} />
            <Route path="plantillas" element={<AdminTemplates />} />
            <Route path="promociones" element={<AdminPromotionalGift />} />
            <Route path="auditoria" element={<AdminAuditLog />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
