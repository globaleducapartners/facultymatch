export const COLORS = {
  navy: "#0D2240",
  blue: "#1B4FD8",
  cyan: "#1B4FD8",
  orange: "#FF6A1A",
  gray: "#F1F5F9",
  text: "#334155"
};

export const baseTemplate = (content: string, locale: "es" | "en" = "es") => `
<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #EEF2FF; margin: 0; padding: 0; color: ${COLORS.text}; }
    .outer { padding: 40px 20px; }
    .container { max-width: 580px; margin: 0 auto; background: white; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 60px rgba(30,58,138,0.12); }
    .header { background: ${COLORS.navy}; padding: 32px 40px 28px; text-align: center; }
    .logo-mark { vertical-align: middle; border-radius: 6px; margin-right: 8px; }
    .logo-text { color: white; font-size: 22px; font-weight: 900; letter-spacing: -0.5px; vertical-align: middle; }
    .tagline { color: rgba(255,255,255,0.55); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 3px; margin-top: 6px; }
    .content { padding: 44px 40px; }
    .greeting { font-size: 26px; font-weight: 900; color: ${COLORS.navy}; margin: 0 0 16px; line-height: 1.2; }
    .body-text { font-size: 15px; color: #475569; line-height: 1.7; margin: 0 0 20px; }
    .cta-box { background: linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%); border: 1px solid #BFDBFE; border-radius: 16px; padding: 28px; margin: 28px 0; text-align: center; }
    .cta-label { font-size: 11px; font-weight: 800; color: #3B82F6; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; }
    .button { display: inline-block; padding: 16px 40px; background: ${COLORS.blue}; color: white !important; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 15px; letter-spacing: -0.3px; box-shadow: 0 8px 20px rgba(27,79,216,0.35); }
    .button-orange { background: ${COLORS.orange}; box-shadow: 0 8px 20px rgba(255,106,26,0.35); }
    .steps { margin: 28px 0; }
    .step { display: flex; align-items: flex-start; gap: 14px; margin-bottom: 16px; padding: 14px 16px; background: #F8FAFC; border-radius: 12px; border-left: 3px solid ${COLORS.blue}; }
    .step-num { width: 26px; height: 26px; background: ${COLORS.blue}; color: white; border-radius: 50%; font-size: 12px; font-weight: 900; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .step-text { font-size: 14px; color: #475569; line-height: 1.5; font-weight: 500; }
    .step-title { font-weight: 700; color: ${COLORS.navy}; }
    .divider { height: 1px; background: #E2E8F0; margin: 28px 0; }
    .small { font-size: 12px; color: #94a3b8; line-height: 1.6; }
    .link-text { color: ${COLORS.blue}; word-break: break-all; font-size: 12px; }
    .footer { background: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 28px 40px; text-align: center; }
    .footer-logo { color: ${COLORS.navy}; font-size: 14px; font-weight: 900; letter-spacing: -0.5px; margin-bottom: 8px; }
    .footer-text { font-size: 11px; color: #94a3b8; line-height: 1.6; }
  </style>
</head>
<body>
<div class="outer">
  <div class="container">
    <div class="header">
      <img src="https://www.facultymatch.app/icon-192.png" width="30" height="30" alt="" class="logo-mark">
      <span class="logo-text">facultymatch</span>
      <div class="tagline">${locale === "en" ? "Verified academic directory" : "Directorio académico verificado"}</div>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <div class="footer-logo">facultymatch</div>
      <div class="footer-text">
        &copy; 2026 FacultyMatch Network &mdash; ${locale === "en" ? "Raising the bar for higher education worldwide." : "Elevando los estándares de la educación superior global."}<br>
        ${locale === "en" ? "If you didn't request this email, you can safely ignore it." : "Si no solicitaste este correo, puedes ignorarlo de forma segura."}
      </div>
    </div>
  </div>
</div>
</body>
</html>
`;

export const getFacultyConfirmEmail = (name: string, confirmLink: string) => baseTemplate(`
  <div class="greeting">¡Bienvenido, ${name}!</div>
  <p class="body-text">
    Ya casi estás dentro. Solo necesitamos confirmar tu correo electrónico para activar tu cuenta y empezar a conectarte con instituciones universitarias de todo el mundo.
  </p>

  <div class="cta-box">
    <div class="cta-label">Paso siguiente</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Haz clic en el botón para confirmar tu cuenta y acceder a tu dashboard de docente.</p>
    <a href="${confirmLink}" class="button">Confirmar mi cuenta &rarr;</a>
  </div>

  <div class="steps">
    <div class="step">
      <div class="step-num">1</div>
      <div class="step-text"><span class="step-title">Confirma tu email</span><br>Haz clic en el botón de arriba para activar tu acceso.</div>
    </div>
    <div class="step">
      <div class="step-num">2</div>
      <div class="step-text"><span class="step-title">Completa tu perfil</span><br>Añade tu foto, experiencia, áreas de especialidad y preferencias.</div>
    </div>
    <div class="step">
      <div class="step-num">3</div>
      <div class="step-text"><span class="step-title">Empieza a recibir ofertas</span><br>Tu perfil estará visible para instituciones verificadas de todo el mundo.</div>
    </div>
  </div>

  <div class="divider"></div>
  <p class="small">Si el botón no funciona, copia este enlace en tu navegador:</p>
  <p class="link-text">${confirmLink}</p>
`);

const SITE_URL = "https://www.facultymatch.app";
const LINKEDIN_URL = "https://www.linkedin.com/company/facultymatch";
const INSTAGRAM_URL = "https://www.instagram.com/facultymatch.app/";

const socialButton = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;margin:4px 4px;padding:10px 18px;border:1px solid #D8E2EF;border-radius:10px;color:${COLORS.navy};font-size:13px;font-weight:700;text-decoration:none;background:#fff;">${label}</a>`;

// Se envía justo después de activar la cuenta (confirmActivation). Es la
// bienvenida a la comunidad: cómo funciona la plataforma, por qué merece la
// pena unirse y dónde seguirnos. Sin promesas que dependan de la verificación.
export const getFacultyWelcomeEmail = (name: string) => baseTemplate(`
  <div class="greeting">Bienvenido a FacultyMatch, ${name}</div>
  <p class="body-text">
    Tu cuenta ya está activa. FacultyMatch es el directorio de talento docente de la educación superior donde cada perfil lo revisa una persona de nuestro equipo. Así las instituciones encuentran a quien busca de verdad, y tú apareces con un sello que se nota.
  </p>

  <div class="cta-box">
    <div class="cta-label">Siguiente paso</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Completa tu perfil en unos minutos. Puedes subir tu CV o rellenarlo tú mismo.</p>
    <a href="${SITE_URL}/app/faculty/onboarding" class="button">Completar mi perfil &rarr;</a>
  </div>

  <div class="steps">
    <div class="step">
      <div class="step-num">1</div>
      <div class="step-text"><span class="step-title">Crea tu perfil</span><br>Formación, áreas de especialidad, idiomas y experiencia docente. Lo que importa a una institución, en una sola página.</div>
    </div>
    <div class="step">
      <div class="step-num">2</div>
      <div class="step-text"><span class="step-title">Lo verificamos</span><br>Una persona de nuestro equipo revisa tu perfil. Cuando lo apruebe, recibirás tu sello de perfil verificado.</div>
    </div>
    <div class="step">
      <div class="step-num">3</div>
      <div class="step-text"><span class="step-title">Te encuentran</span><br>Las instituciones filtran por área, idioma y disponibilidad. Tú decides quién ve tu perfil y puedes bloquear a las instituciones que quieras.</div>
    </div>
  </div>

  <div class="divider"></div>

  <p class="greeting" style="font-size:18px;margin-bottom:8px;">Formar parte de la comunidad</p>
  <p class="body-text">
    Cuantos más docentes y expertos verificados somos, más valor tiene el directorio para todos. Síguenos para enterarte de novedades, convocatorias y contenidos pensados para quien da clase y quien contrata a docentes.
  </p>
  <div style="text-align:center;margin:8px 0 22px;">
    ${socialButton(LINKEDIN_URL, "Seguirnos en LinkedIn")}
    ${INSTAGRAM_URL ? socialButton(INSTAGRAM_URL, "Seguirnos en Instagram") : ""}
    ${socialButton(`${SITE_URL}/resources#newsletter`, "Apuntarme a la newsletter")}
  </div>

  <div class="step" style="display:block;">
    <div class="step-text"><span class="step-title">Recursos para docentes</span><br>Guías, estándares y análisis sobre selección de talento académico: <a href="${SITE_URL}/resources" style="color:${COLORS.blue};font-weight:700;">ver recursos</a>.</div>
  </div>
  <div class="step" style="display:block;">
    <div class="step-text"><span class="step-title">Invita a colegas</span><br>Si conoces a docentes que encajarían, invítalos desde tu panel: <a href="${SITE_URL}/app/faculty/referrals" style="color:${COLORS.blue};font-weight:700;">invita y gana</a>.</div>
  </div>

  <p class="body-text" style="margin-top:24px;">¿Dudas? Responde a este correo o escríbenos a support@facultymatch.app. Estaremos encantados de ayudarte.</p>
`);

export const getInstitutionWelcomeEmail = (name: string, institution: string) => baseTemplate(`
  <div class="greeting">Bienvenido a FacultyMatch, ${name}</div>
  <p class="body-text">
    Hemos activado la cuenta institucional para <strong>${institution}</strong>. Ya puedes empezar a explorar nuestro repositorio de talento académico verificado.
  </p>
  <div class="cta-box">
    <div class="cta-label">Empieza a buscar docentes</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Accede al buscador de perfiles, aplica filtros por área, idioma y modalidad.</p>
    <a href="https://facultymatch.app/app/institution" class="button button-orange">Buscar Docentes &rarr;</a>
  </div>
  <div class="steps">
    <div class="step">
      <div class="step-num">1</div>
      <div class="step-text"><span class="step-title">Completa el perfil institucional</span><br>Añade el nombre, logo y datos de contacto de tu institución.</div>
    </div>
    <div class="step">
      <div class="step-num">2</div>
      <div class="step-text"><span class="step-title">Busca y filtra talento</span><br>Accede al directorio completo con filtros por área, idioma y modalidad.</div>
    </div>
    <div class="step">
      <div class="step-num">3</div>
      <div class="step-text"><span class="step-title">Contacta directamente</span><br>Envía solicitudes de colaboración y guarda tus perfiles favoritos.</div>
    </div>
  </div>
  <p class="body-text" style="margin-top:24px;">Gracias por confiar en FacultyMatch para construir los claustros de excelencia de tu institución.</p>
`);

export const getConfirmEmail = (link: string) => baseTemplate(`
  <div class="greeting">Confirma tu cuenta</div>
  <p class="body-text">Gracias por unirte a FacultyMatch. Confirma tu dirección de correo para activar tu cuenta.</p>
  <div class="cta-box">
    <a href="${link}" class="button">Confirmar mi cuenta &rarr;</a>
  </div>
  <div class="divider"></div>
  <p class="small">Si el botón no funciona, copia este enlace en tu navegador:</p>
  <p class="link-text">${link}</p>
`);

export const getActivationEmail = (name: string, activationLink: string) => baseTemplate(`
  <div class="greeting">Activa tu cuenta, ${name}</div>
  <p class="body-text">
    Tu cuenta en FacultyMatch ha sido creada. Solo falta un paso: confirma tu correo electrónico para empezar a completar tu perfil y conectar con instituciones universitarias de todo el mundo.
  </p>

  <div class="cta-box">
    <div class="cta-label">Paso siguiente</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Haz clic en el botón para activar tu cuenta y acceder al asistente de creación de perfil.</p>
    <a href="${activationLink}" class="button">Activar mi cuenta &rarr;</a>
  </div>

  <div class="steps">
    <div class="step">
      <div class="step-num">1</div>
      <div class="step-text"><span class="step-title">Confirma tu email</span><br>Haz clic en el enlace de arriba para verificar tu dirección de correo.</div>
    </div>
    <div class="step">
      <div class="step-num">2</div>
      <div class="step-text"><span class="step-title">Completa tu perfil</span><br>Rellena tu información académica, experiencia y preferencias en unos minutos.</div>
    </div>
    <div class="step">
      <div class="step-num">3</div>
      <div class="step-text"><span class="step-title">Empieza a recibir ofertas</span><br>Tu perfil estará visible para instituciones verificadas de todo el mundo.</div>
    </div>
  </div>

  <p class="body-text" style="font-size:13px;color:#94a3b8;">
    Este enlace expira en 24 horas. Si no solicitaste esta cuenta, puedes ignorar este correo.
  </p>

  <div class="divider"></div>
  <p class="small">Si el botón no funciona, copia este enlace en tu navegador:</p>
  <p class="link-text">${activationLink}</p>
`);

// ── Correo a la comunidad: agradecimiento + Invita y Gana ────────────────────
// Se envía de forma individual (nombre y enlace personal de cada docente) con
// scripts/send-community-email.ts. Maquetación con tablas y estilos en línea
// para que se vea igual en Gmail, Outlook y móviles.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function firstNameOf(fullName: string | null | undefined): string {
  const words = (fullName || "")
    .replace(/\b(dr|dra|prof|profa|d|da|doctor|doctora|mg|mgtr|lic|coach|ma|mª)\.?(?=\s)/gi, " ")
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0] || "";
  if (!first) return "";
  return first.charAt(0).toLocaleUpperCase("es") + first.slice(1).toLocaleLowerCase("es");
}

export const COMMUNITY_EMAIL_SUBJECT = (name: string) =>
  name ? `${name}, gracias por confiar en FacultyMatch` : "Gracias por confiar en FacultyMatch";

export function getCommunityInviteEmail(opts: { name: string; referralLink: string; verified: boolean }) {
  const { name, referralLink, verified } = opts;
  const site = "https://www.facultymatch.app";
  const p = "margin:0 0 18px;font-size:16px;line-height:1.7;color:#334155;";
  const shareText = `Estoy en FacultyMatch, un directorio de docentes y expertos verificados para universidades y escuelas de negocio. Crea tu perfil gratis aquí: ${referralLink}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const mailto = `mailto:?subject=${encodeURIComponent("Te recomiendo FacultyMatch")}&body=${encodeURIComponent(shareText)}`;

  const profileBlock = verified
    ? ""
    : `<p style="${p}">Un detalle: tu perfil todavía no está verificado. Entra, completa lo que falte y lo revisamos. Un perfil verificado da confianza a quien recibe tu invitación y es el que las instituciones encuentran.</p>
       <p style="margin:0 0 26px;"><a href="${site}/app/faculty" style="color:#1B4FD8;font-weight:700;text-decoration:none;">Completar mi perfil &rarr;</a></p>`;

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(COMMUNITY_EMAIL_SUBJECT(name))}</title></head>
<body style="margin:0;padding:0;background:#EEF2F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Tu enlace personal y cómo conseguir 1 año de plan Professional entre todos.</div>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#EEF2F9;padding:32px 12px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;">
  <tr><td style="background:#0D2240;padding:26px 40px;text-align:center;">
    <img src="${site}/icon-192.png" width="28" height="28" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">
    <span style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;vertical-align:middle;">facultymatch</span>
  </td></tr>
  <tr><td style="padding:40px 40px 12px;">
    <h1 style="margin:0 0 22px;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.03em;color:#0D2240;">${name ? `Hola, ${esc(name)}` : "Hola"}</h1>
    <p style="${p}">Te escribo para darte las gracias. Cuando creaste tu perfil en FacultyMatch confiaste en una idea que todavía estamos construyendo: que las instituciones encuentren al profesorado por lo que sabe y no por el CV que dejó en un portal de empleo.</p>
    <p style="${p}">Un directorio vale lo que valen sus perfiles. Cuantos más seamos, mejor lo haremos: más opciones para las instituciones, más visibilidad para cada docente y más valor para el tuyo.</p>
    <p style="${p}"><strong style="color:#0D2240;">Por eso te propongo algo concreto.</strong> En tu cuenta, en la sección <em>Invita y Gana</em>, tienes tu enlace personal. Cuando 10 colegas se registren con él y verifiquen su perfil, te regalamos <strong style="color:#0D2240;">1 año del plan Professional</strong>, sin coste. Y si invitas por email desde esa misma sección, tu colega recibe además un código de invitación con un mes de Professional gratis.</p>
    ${profileBlock}
  </td></tr>
  <tr><td style="padding:0 40px 8px;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#EEF2F9;border-radius:12px;">
      <tr><td style="padding:22px 24px;">
        <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#5E6F8E;">Tu enlace personal</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.5;word-break:break-all;"><a href="${referralLink}" style="color:#1B4FD8;text-decoration:none;">${referralLink}</a></p>
        <a href="${site}/app/faculty/referrals" style="display:inline-block;background:#1B4FD8;color:#ffffff;padding:13px 26px;border-radius:10px;font-weight:700;font-size:15px;text-decoration:none;">Ver mis invitaciones</a>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:22px 40px 8px;">
    <p style="margin:0 0 10px;font-size:15px;line-height:1.6;color:#334155;">¿Quieres enviarlo ya? Elige cómo:</p>
    <p style="margin:0 0 26px;font-size:15px;"><a href="${whatsapp}" style="color:#1B4FD8;font-weight:700;text-decoration:none;">Compartir por WhatsApp</a> &nbsp;·&nbsp; <a href="${mailto}" style="color:#1B4FD8;font-weight:700;text-decoration:none;">Compartir por email</a></p>
    <p style="${p}">Y si tienes ideas, dudas o algo que echas de menos, responde a este correo. Lo leo yo.</p>
    <p style="margin:0 0 34px;font-size:16px;line-height:1.6;color:#334155;">Gracias de nuevo por estar.<br><strong style="color:#0D2240;">Miguel</strong><br><span style="color:#5E6F8E;font-size:14px;">FacultyMatch</span></p>
  </td></tr>
  <tr><td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:22px 40px;text-align:center;">
    <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">Recibes este mensaje porque tienes una cuenta en FacultyMatch (Grupo Global Educa SL).<br>Si prefieres no recibir más mensajes como este, responde con la palabra &laquo;baja&raquo; y lo gestionamos.</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}
