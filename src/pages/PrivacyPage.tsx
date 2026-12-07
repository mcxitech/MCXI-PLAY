import { useTranslation } from 'react-i18next'

export default function PrivacyPage() {
  const { i18n } = useTranslation()
  const isEn = i18n.language.startsWith('en')

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 md:py-20">
      <h1 className="text-3xl font-bold text-white mb-8">{isEn ? 'Privacy Notice' : 'Aviso de Privacidad'}</h1>
      <div className="prose prose-invert prose-purple max-w-none text-purple-200 space-y-4 text-sm leading-relaxed">
        {isEn ? (
          <>
            <p>
              <strong className="text-white">MCXI</strong> is responsible for processing the personal
              data you provide when using the MCXI Play platform.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Data We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Buyer's name and email address (when requesting a purchase).</li>
              <li>Names included in the game customization.</li>
              <li>Dedication and visual preferences chosen.</li>
            </ul>
            <h2 className="text-xl font-semibold text-white mt-6">Use of Data</h2>
            <p>
              Your data is used exclusively to process your order, generate the personalized game,
              and communicate with you regarding your purchase. We do not sell or share your
              information with third parties.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Contact</h2>
            <p>
              To exercise your data access, rectification, cancellation, or opposition rights,
              please write to our contact email.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong className="text-white">MCXI</strong> es responsable del tratamiento de los datos
              personales que usted proporcione al utilizar la plataforma MCXI Play.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Datos que recopilamos</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Nombre y correo electrónico del comprador (al solicitar una compra).</li>
              <li>Nombres incluidos en la personalización del juego.</li>
              <li>Dedicatoria y preferencias visuales elegidas.</li>
            </ul>
            <h2 className="text-xl font-semibold text-white mt-6">Uso de los datos</h2>
            <p>
              Sus datos se utilizan exclusivamente para procesar su pedido, generar el juego
              personalizado y comunicarnos con usted respecto a su compra. No vendemos ni
              compartimos su información con terceros.
            </p>
            <h2 className="text-xl font-semibold text-white mt-6">Contacto</h2>
            <p>
              Para ejercer sus derechos de acceso, rectificación, cancelación u oposición (ARCO),
              puede escribirnos a nuestro correo de contacto.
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
