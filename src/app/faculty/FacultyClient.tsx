"use client";
// src/app/faculty/FacultyClient.tsx — FacultyMatch v3 (Tailwind + tokens de marca)

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/Navbar";
import { Row, SectionRows, SectionSteps } from "@/components/sections/skeleton";
import { IMAGES, imageText } from "@/lib/images";
import { useI18n } from "@/lib/i18n/useI18n";
import { Faq } from "@/components/sections/Faq";

const FACULTY_FAQ = [
  { q: "¿Qué es FacultyMatch?", a: "FacultyMatch es un directorio de docentes, investigadores y expertos con perfil verificado. Las universidades y escuelas de negocio buscan por área de conocimiento y contactan directamente con quien encaja, sin intermediarios." },
  { q: "¿Qué perfiles pueden registrarse?", a: "Docentes universitarios, investigadores y profesionales con experiencia que quieren dar clase o colaborar con instituciones: médicos, abogados, directivos, ingenieros, comunicadores y más." },
  { q: "¿Tiene coste crear mi perfil?", a: "No. El plan Basic es gratuito para siempre y FacultyMatch no cobra comisiones por las colaboraciones que acuerdes con una institución." },
  { q: "¿Cómo se verifica mi perfil?", a: "Cuando publicas tu perfil, el equipo de FacultyMatch revisa tu titulación, tu trayectoria y tus perfiles académicos. Si todo es correcto, recibes el distintivo Verificado, una página pública con tu enlace y un PDF verificable. Si cambias datos sensibles, como titulaciones o institución actual, se vuelve a revisar." },
  { q: "¿Quién puede ver mi perfil?", a: "Tú decides. Puedes mantenerlo privado o hacerlo público para que aparezca en el directorio y en buscadores, y puedes bloquear instituciones concretas. Estas opciones de privacidad están disponibles en todos los planes, incluido el gratuito." },
] as const;

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

const FACULTY_STEPS = [
  {
    title: "Publica en 10 minutos",
    visual: "publish" as const,
    body: "Sube tu CV o rellénalo tú mismo. Un experto de nuestro equipo revisa y aprueba cada perfil antes de publicarlo.",
  },
  {
    title: "Llegas a quien te busca",
    visual: "search" as const,
    body: "Las instituciones filtran por área, idioma y disponibilidad real. Apareces cuando alguien necesita justo lo que ofreces.",
  },
  {
    title: "Tú decides el sí",
    visual: "decide" as const,
    body: "La institución contacta directamente. Tú pones las condiciones, el ritmo y el precio. Tú aceptas o rechazas.",
  },
] as const;

const PROFILES = [
  {
    label: "Docente universitario",
    desc: "Profesores titulares, investigadores y doctores que quieren ampliar su docencia en otras instituciones sin abandonar su puesto actual. Tu acreditación ANECA o ORCID te da prioridad en búsquedas.",
    examples: ["Doctor en Economía · UAM", "Catedrática de Derecho · UCM", "Investigador en IA · UPM"],
  },
  {
    label: "Experto profesional",
    desc: "Directivos, médicos especialistas, abogados, ingenieros o consultores con experiencia real que quieren compartir su conocimiento en programas ejecutivos y másters. El aula te necesita precisamente porque has estado en el campo.",
    examples: ["Médico especialista · 15 años", "Director de Operaciones", "Abogada Mercantil · Bufete"],
  },
  {
    label: "Educador independiente",
    desc: "Formadores, consultores independientes y creadores de contenido educativo que buscan respaldo institucional. Si sabes algo que vale la pena enseñar, estás en el lugar correcto.",
    examples: ["Consultor de Liderazgo", "Formador en Digital", "Especialista en Marketing"],
  },
] as const;

const BENEFITS = [
  {
    title: "Visible para quien importa",
    desc: "Tu perfil llega a directores de programa, no a RRHH genérico. Estructurado exactamente como ellos necesitan verlo: área, idioma, disponibilidad, acreditación.",
  },
  {
    title: "Sin buscar oportunidades",
    desc: "Publicas una vez. Las instituciones te encuentran cuando necesitan exactamente lo que tú ofreces. Sin prospectar, sin networking forzado.",
  },
  {
    title: "Privacidad total",
    desc: "Tu institución actual no sabe que estás aquí, a menos que tú quieras. Bloqueo selectivo por nombre de institución disponible en el plan gratuito.",
  },
  {
    title: "Siempre gratuito para entrar",
    desc: "El plan básico es para siempre gratuito. Publicas, recibes solicitudes y decides. Sin pagar nada para empezar. Sin sorpresas.",
  },
] as const;

export default function FacultyClient() {
  const { locale, t, href } = useI18n();
  const { ref: pricingRef, inView: pricingVisible } = useInView(0.1);

  return (
    <div className="bg-white font-sans">
      <Navbar />

      {/* ── HERO ── */}
      <section className="bg-white px-6 pb-14 pt-16 md:px-8 md:pb-20 md:pt-[88px]">
        <div className="mx-auto grid max-w-[1180px] items-center gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-14">
          <div>
            <span className="mb-4 inline-flex items-center border-l-2 border-[#FF6A1A] py-0.5 pl-3 font-mono text-[11px] font-bold uppercase tracking-[0.09em] text-fm-blue">
              {t("Para docentes y expertos profesionales")}
            </span>
            <h1 className="mb-4 text-[2rem] font-black leading-[1.08] tracking-[-0.035em] text-fm-ink md:text-[clamp(2.1rem,3.4vw,2.9rem)]">
              {t("Lo que la IA no puede sustituir es")} <span className="text-fm-blue">{t("tu experiencia.")}</span>
            </h1>
            <p className="mb-7 max-w-[480px] text-base leading-[1.7] text-[#5B6B85]">
              {t("Médicos, investigadores, directivos, abogados, comunicadores. FacultyMatch los conecta con universidades y escuelas de negocio que buscan exactamente lo que ellos saben.")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <button className="rounded-[10px] bg-fm-blue px-7 py-[13px] text-[14px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(27,79,216,0.5)] transition-all duration-150 ease-out hover:opacity-90 active:scale-[0.97]">
                  {t("Publicar mi perfil →")}
                </button>
              </Link>
              <Link href="/login">
                <button className="rounded-[10px] border-[1.5px] border-fm-border px-6 py-[13px] text-[14px] font-semibold text-fm-navy transition-transform duration-150 ease-out active:scale-[0.97]">
                  {t("Ya tengo cuenta")}
                </button>
              </Link>
            </div>
          </div>

          <div className="relative mx-auto mb-7 w-full max-w-[460px] md:mx-0 md:mb-8 md:max-w-none">
            <div className="relative aspect-[5/5.4] overflow-hidden rounded-2xl border border-fm-border">
              <Image
                src={IMAGES.docenteTableta.src}
                alt={imageText(IMAGES.docenteTableta, locale).alt}
                title={imageText(IMAGES.docenteTableta, locale).title}
                fill
                priority
                sizes="(min-width: 768px) 560px, 92vw"
                className="object-cover object-[50%_20%]"
              />
            </div>
            <div className="absolute -bottom-7 left-3 w-[84%] rounded-2xl border border-[#E1E7F5] bg-white p-3.5 shadow-[0_28px_52px_-24px_rgba(13,34,64,0.45)] md:-left-7 md:w-[300px]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-fm-navy text-[11px] font-extrabold text-white">DR</div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-fm-navy">{t("Doctora en Marketing digital")}</div>
                  <div className="text-[11.5px] leading-tight text-[#5E6F8E]">{t("Docente universitaria · Valencia")}</div>
                </div>
                <span className="ml-auto shrink-0 rounded-[5px] bg-fm-gold/15 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.03em] text-[#B77A1B]">{t("Verificado")}</span>
              </div>
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[#EEF1F8]"><i className="block h-full w-[92%] rounded-full bg-fm-blue" /></div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ── */}
      <SectionSteps
        locale={locale}
        title={t("De la experiencia al aula.")}
        subtitle={t("Sin intermediarios. Sin comisiones por contratación.")}
        steps={FACULTY_STEPS.map((s) => ({ ...s, title: t(s.title), body: t(s.body) }))}
      />

      <SectionRows>
        <Row
          title={t("Hay un sitio para cada tipo de experiencia.")}
          body={t("Si sabes algo que vale la pena enseñar, estás en el lugar correcto. El aula te necesita precisamente porque has estado en la práctica.")}
        >
          <div className="grid gap-2.5">
            {PROFILES.map((p, i) => {
              const photo = [IMAGES.investigador, IMAGES.medico, IMAGES.formadora][i];
              return (
                <div key={p.label} className="flex items-start gap-3.5 rounded-[10px] border border-[#E1E7F5] bg-white p-3.5">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={photo.src}
                      alt={imageText(photo, locale).alt}
                      title={imageText(photo, locale).title}
                      fill
                      sizes="56px"
                      className={`object-cover ${i === 2 ? "object-[35%_30%]" : "object-[50%_25%]"}`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 text-sm font-bold text-fm-navy">{t(p.label)}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.examples.map((e) => (
                        <span key={e} className="rounded-md border border-[#E1E7F5] bg-fm-surface px-2 py-[3px] text-xs text-[#5B6B85]">
                          {t(e)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Row>

        <Row
          flip
          title={t("Tu institución actual no verá tu perfil, a menos que tú quieras.")}
          body={t("El bloqueo selectivo de instituciones está disponible en todos los planes, incluso el gratuito. Añade tu centro actual y nadie allí podrá ver tu perfil ni tus datos de contacto.")}
          href="/signup"
          cta={t("Publicar con privacidad →")}
        >
          <div>
            <div className="relative aspect-[16/9] overflow-hidden rounded-[14px]">
              <Image
                src={IMAGES.confianza.src}
                alt={imageText(IMAGES.confianza, locale).alt}
                title={imageText(IMAGES.confianza, locale).title}
                fill
                sizes="(min-width: 768px) 520px, 100vw"
                className="object-cover object-[50%_30%]"
              />
            </div>
          <div className="relative mx-3 -mt-12 rounded-[14px] bg-white p-5 shadow-[0_18px_36px_-14px_rgba(13,34,64,0.35)] sm:mx-5">
            <div className="flex items-center gap-3 border-b border-[#E1E7F5] pb-3.5 text-sm text-fm-navy">
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded bg-fm-blue">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
              </span>
              {t("Visible en el directorio")}
            </div>
            <h3 className="mb-2 mt-[18px] text-[13px] font-bold text-fm-navy">{t("Instituciones bloqueadas")}</h3>
            {["Universidad Complutense de Madrid", "ENAE Business School"].map((n) => (
              <div key={n} className="mb-2 flex items-center justify-between rounded-lg border border-[#E1E7F5] bg-[#FBFCFE] px-3 py-[9px] text-[13px] text-fm-navy">
                <span>{n}</span><span className="text-[#5E6F8E]">{t("Quitar")}</span>
              </div>
            ))}
            <span className="text-[13px] font-bold text-fm-blue">{t("+ Bloquear otra institución")}</span>
          </div>
          </div>
        </Row>

        <Row
          title={t("Lo que hace diferente estar en FacultyMatch.")}
          bullets={BENEFITS.map((b) => (
            <>
              <b>{t(b.title)}.</b> {t(b.desc)}
            </>
          ))}
        >
          <div className="relative aspect-[4/3.1] overflow-hidden rounded-[14px]">
            <Image
              src={IMAGES.presentacion.src}
              alt={imageText(IMAGES.presentacion, locale).alt}
              title={imageText(IMAGES.presentacion, locale).title}
              fill
              sizes="(min-width: 768px) 520px, 100vw"
              className="object-cover object-[45%_30%]"
            />
          </div>
        </Row>
      </SectionRows>

      {/* ── PRECIOS ── */}
      <section id="precios" className="bg-white px-6 py-16 md:px-8 md:py-[88px]">
        <div className="mx-auto max-w-[1120px]">
          <div className="mb-13 text-center">
            <h2 className="text-[26px] font-extrabold tracking-[-0.04em] text-fm-ink md:text-[clamp(28px,3vw,40px)]">
              {t("Para docentes y expertos, sin coste de entrada.")}
            </h2>
          </div>

          <div ref={pricingRef} className="mx-auto grid max-w-[780px] gap-5 md:grid-cols-2">
            {/* Basic */}
            <div
              className="rounded-[20px] border border-fm-border bg-fm-surface p-8 transition-transform duration-500"
              style={{ transform: pricingVisible ? "translateY(0)" : "translateY(10px)" }}
            >
              <div className="mb-[18px] font-sans text-sm font-bold text-[#5E6F8E]">
                {t("Plan Basic")}
              </div>
              <div className="mb-1 text-5xl font-black leading-none tracking-[-0.05em] text-fm-ink">{t("0 €")}</div>
              <div className="mb-7 text-[13px] text-[#5E6F8E]">{t("siempre gratuito")}</div>
              <div className="mb-8 flex flex-col gap-3">
                {[
                  t("Perfil en el directorio"),
                  t("Recepción de solicitudes de instituciones"),
                  t("Control de disponibilidad"),
                  t("Visibilidad pública básica"),
                  t("Bloqueo de instituciones específicas"),
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] bg-fm-blue/10">
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="#1B4FD8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-sm text-fm-muted">{f}</span>
                  </div>
                ))}
              </div>
              <Link href="/signup">
                <button className="w-full rounded-[10px] border-[1.5px] border-fm-navy py-3.5 text-sm font-semibold text-fm-navy transition-transform duration-150 ease-out active:scale-[0.97]">
                  {t("Empezar gratis")}
                </button>
              </Link>
            </div>

            {/* Pro */}
            <div
              className="relative overflow-hidden rounded-[20px] bg-fm-navy p-8 transition-transform duration-500"
              style={{ transitionDelay: "0.1s", transform: pricingVisible ? "translateY(0)" : "translateY(10px)" }}
            >
              <div className="mb-[18px] font-sans text-sm font-bold text-[#9DB8FF]">
                {t("Plan Professional")}
              </div>
              <div className="mb-1 text-5xl font-black leading-none tracking-[-0.05em] text-white">{t("29 €")}</div>
              <div className="mb-7 text-[13px] text-white/60">{t("al año · sin permanencia")}</div>
              <div className="mb-8 flex flex-col gap-3">
                {[
                  t("Todo lo del Plan Basic"),
                  t("Posicionamiento prioritario en búsquedas"),
                  t("Estadísticas avanzadas de visitas a tu perfil"),
                  t("Visibilidad preferente ante instituciones objetivo"),
                  t("Soporte por email prioritario"),
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] bg-[#9DB8FF]/15">
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="#9DB8FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-sm text-white/65">{f}</span>
                  </div>
                ))}
              </div>
              <Link href="/checkout?plan=faculty-pro">
                <button className="w-full rounded-[10px] bg-fm-blue py-3.5 text-sm font-bold text-white transition-all duration-150 ease-out hover:opacity-90 active:scale-[0.97]">
                  {t("Activar Professional")}
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Faq title={t("Preguntas frecuentes de docentes")} items={FACULTY_FAQ.map((i) => ({ q: t(i.q), a: t(i.a) }))} />

      {/* ── CTA FINAL ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-fm-navy to-fm-blue">
        <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-8 px-6 py-16 md:flex-row md:items-center md:px-8 md:py-18">
          <div>
            <h2 className="text-2xl font-extrabold leading-[1.1] tracking-[-0.04em] text-white md:text-[clamp(24px,2.8vw,36px)]">
              {t("Publica hoy. Recibe tu primera solicitud esta semana.")}
            </h2>
            <p className="mt-2.5 text-[13px] text-white/60">
              {t("Sin permanencia. Sin proceso de admisión previo. Sin comisiones.")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/signup">
              <button className="rounded-[10px] bg-white px-[30px] py-3.5 text-sm font-bold text-fm-ink transition-all duration-150 ease-out hover:opacity-90 active:scale-[0.97]">
                {t("Publicar mi perfil")}
              </button>
            </Link>
            <Link href="/signup?intent=institution">
              <button className="rounded-[10px] border-[1.5px] border-white/25 px-[30px] py-3.5 text-sm text-white/75 transition-transform duration-150 ease-out active:scale-[0.97]">
                {t("Soy institución")}
              </button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
