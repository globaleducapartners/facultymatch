import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { ArticleHeader } from "@/components/resources/ArticleHeader";
import { articleMetadata } from "@/lib/articles";

export const metadata: Metadata = articleMetadata("estandares-verificacion");

export default function BlogPostVerificacion() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />
      <main className="max-w-3xl mx-auto px-6 py-16">
        <ArticleHeader slug="estandares-verificacion" />

        <div className="prose prose-lg max-w-none space-y-8 text-gray-700">
          <p className="text-lg font-medium leading-relaxed">
            La credibilidad de FacultyMatch depende de la calidad y la autenticidad de los perfiles que alberga. Por eso cada perfil lo revisa una persona de nuestro equipo antes de aparecer en el directorio. Aquí te explicamos qué pedimos, qué comprobamos y qué significa el sello <strong>Verificado</strong>, sin adornos.
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Principios de nuestro proceso</h2>
          <p>
            Se basa en tres ideas: <strong>revisión humana</strong> (siempre decide una persona, no un algoritmo), <strong>trazabilidad</strong> (cada verificación queda registrada con la fecha y la persona que la realizó) y <strong>transparencia</strong> (si rechazamos un perfil, te decimos el motivo y puedes corregirlo).
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Paso 1: Cuenta con correo confirmado</h2>
          <p>
            Al registrarte te enviamos un enlace de activación, válido durante 24 horas. Confirmarlo demuestra que controlas la dirección de correo con la que te registras. No exigimos un correo institucional: puedes usar el que prefieras.
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Paso 2: Un perfil completo</h2>
          <p>
            Para solicitar la verificación, el perfil debe tener estos datos:
          </p>
          <ul className="space-y-2">
            {[
              "Titular académico",
              "Ubicación",
              "Años de experiencia docente",
              "Idiomas",
              "Al menos un área de especialidad",
              "Un documento que respalde tu trayectoria (por ejemplo, tu CV en PDF o Word)",
              "Perfil configurado como público"
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 size={18} className="text-fm-blue flex-shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p>
            Tus enlaces profesionales (LinkedIn, ORCID, Google Scholar) y, si la tienes, tu acreditación ANECA (la de la agencia española que acredita al profesorado universitario) son opcionales, pero ayudan a la revisión.
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Paso 3: Revisión manual</h2>
          <p>
            Una persona de nuestro equipo revisa el perfil completo: los datos que has declarado, el documento que has subido y los enlaces que has aportado. Comprueba que la información es <strong>coherente</strong> entre sí (titulaciones, trayectoria, instituciones, fechas) y con tu CV, ORCID y LinkedIn, y busca incoherencias o señales de alerta.
          </p>
          <p>
            Esto no equivale a una auditoría externa: <strong>el sello Verificado no garantiza</strong> la exactitud de cada dato del perfil ni de las cualidades del docente. Significa que una persona ha revisado el perfil y no ha encontrado incoherencias.
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Paso 4: El resultado</h2>
          <ul className="space-y-2">
            {[
              "Si se verifica, el perfil recibe el sello Verificado, puedes descargar tu certificado en PDF y, si lo has dejado público, se publica tu ficha en el directorio. Solo los perfiles verificados aparecen en las búsquedas de las instituciones.",
              "Si se rechaza, te indicamos el motivo, puedes corregir el perfil y volver a enviarlo."
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 size={18} className="text-fm-blue flex-shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p>
            Te avisamos del resultado en un plazo habitual de 48 a 72 horas.
          </p>

          <h2 className="text-2xl font-extrabold text-fm-ink mt-10">Si cambias datos importantes</h2>
          <p>
            Si modificas un perfil verificado en alguno de estos campos, vuelve a revisión y deja de aparecer en el directorio hasta que se verifique de nuevo: nombre, nivel académico, titulaciones, acreditación ANECA, doctorado, instituciones donde has impartido, institución actual, Google Scholar u ORCID. Cambiar tu biografía, tu foto, tus idiomas o tus enlaces de LinkedIn o web no afecta al sello.
          </p>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 mt-10">
            <p className="font-bold text-fm-ink text-lg mb-2">¿Eres docente y quieres verificar tu perfil?</p>
            <p className="text-gray-600 mb-4">Crear tu perfil es gratis. Lo completas, lo publicas, y nuestro equipo lo revisa a mano antes de que aparezca en el directorio.</p>
            <Link href="/signup" className="inline-flex items-center gap-2 bg-fm-blue text-white font-bold px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors">
              Crear mi perfil <ArrowLeft size={16} className="rotate-180" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
