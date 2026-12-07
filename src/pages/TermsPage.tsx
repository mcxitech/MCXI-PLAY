import { useTranslation } from 'react-i18next'

export default function TermsPage() {
  const { i18n } = useTranslation()
  const isEn = i18n.language.startsWith('en')

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 md:py-20">
      <h1 className="text-3xl font-bold text-white mb-8">{isEn ? 'Terms and Conditions' : 'Términos y Condiciones'}</h1>
      <div className="prose prose-invert prose-purple max-w-none text-purple-200 space-y-4 text-sm leading-relaxed">
        {isEn ? (
          <>
            <h2 className="text-xl font-semibold text-white mt-6">Service</h2>
            <p>
              MCXI Play is a platform that offers personalized video games as digital gifts.
              By making a purchase, you agree to these terms.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Product</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Each purchase corresponds to a personalized game accessible via an exclusive link.</li>
              <li>The buyer can request a standalone copy (ZIP file) of their game.</li>
              <li>The license granted is for personal use. Reselling or redistributing games is not permitted.</li>
              <li>MCXI reserves the rights to the game engine and source code.</li>
            </ul>
            <h2 className="text-xl font-semibold text-white mt-6">Payments</h2>
            <p>
              Payments are made via bank transfer or deposit. The order is activated once the
              administrator verifies the payment. No automatic charges are made.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Cancellations</h2>
            <p>
              You may request the cancellation of an order before payment is verified.
              Once the gift is activated, refunds are not accepted except in exceptional cases.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-xl font-semibold text-white mt-6">Servicio</h2>
            <p>
              MCXI Play es una plataforma que ofrece videojuegos personalizados como regalos
              digitales. Al realizar una compra, usted acepta estos términos.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Producto</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Cada compra corresponde a un juego personalizado accesible mediante un enlace exclusivo.</li>
              <li>El comprador puede solicitar una copia independiente (archivo ZIP) de su juego.</li>
              <li>La licencia otorgada es de uso personal. No se permite revender ni redistribuir los juegos.</li>
              <li>MCXI se reserva los derechos del motor de juego y el código fuente.</li>
            </ul>
            <h2 className="text-xl font-semibold text-white mt-6">Pagos</h2>
            <p>
              Los pagos se realizan mediante transferencia o depósito bancario. El pedido se activa
              una vez que el administrador verifica el pago. No se realizan cobros automáticos.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Cancelaciones</h2>
            <p>
              Puede solicitar la cancelación de un pedido antes de que el pago sea verificado.
              Una vez activado el regalo, no se aceptan devoluciones salvo en casos excepcionales.
            </p>
          </>
        )}
        <p className="text-purple-500 mt-8 text-xs">
          {isEn ? 'Last updated: October 2026.' : 'Última actualización: octubre 2026.'}
        </p>
      </div>
    </div>
  )
}
