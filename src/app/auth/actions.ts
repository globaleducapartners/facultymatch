"use server";

import { createClient, createAdminClient } from "@/lib/supabase-server";
import { LEGAL_VERSION } from "@/lib/legal";
import { sendWelcomeEmail, sendActivationEmail } from "@/lib/emails/service";
import { generateToken, getTokenExpiry } from "@/lib/activation-token";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Resend } from 'resend';
import { notifyAdminNewRegistration } from "@/lib/admin-alerts";
import { attributeReferral } from "@/lib/referrals";
import { rateLimit } from "@/lib/rate-limit";
import { asLocale, localizedHref, t, userLocale } from "@/lib/i18n";
import * as mailEn from "@/lib/emails/en";
import { getRequestLocale } from "@/lib/i18n/server";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || 'FacultyMatch <noreply@facultymatch.app>';

export async function signUp(formData: FormData, isSSO: boolean = false) {
  // Honeypot anti-spam: campo invisible que los bots simples rellenan.
  // Si llega con valor, se descarta el envío sin crear nada ni dar pistas.
  if ((formData.get("website") as string | null)?.trim()) {
    return {};
  }

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;
  const role = formData.get("role") as "faculty" | "institution";
  const institutionName = formData.get("institutionName") as string;
  const referralCode = (formData.get("referralCode") as string | null)?.trim() || null;
  const locale = asLocale(formData.get("locale"));

  const supabase = await createClient();

  if (isSSO) {
    // SSO: la sesión ya existe (viene de Google/Azure vía /auth/callback);
    // esto es la pantalla "elige tu rol" que Google no puede rellenar por
    // nosotros. Aquí sí exigimos los mismos consentimientos que en el alta
    // por email — antes esta rama no los guardaba en absoluto.
    const termsAccepted = formData.get("terms_accepted") === "on";
    const privacyAccepted = formData.get("privacy_accepted") === "on";
    const marketingOptIn = formData.get("marketing_opt_in") === "on";

    if (!termsAccepted || !privacyAccepted) {
      return { error: t(locale, "Debes aceptar los términos y la política de privacidad.") };
    }
    if (role !== "faculty" && role !== "institution") {
      return { error: t(locale, "Indica si eres docente o institución.") };
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: t(locale, "No se encontró sesión de Google activa. Vuelve a intentarlo.") };

    const resolvedFullName =
      fullName?.trim() ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "Usuario";
    const referralCodeSSO = (formData.get("referralCode") as string | null)?.trim() || null;

    const admin = createAdminClient();
    const { error: ssoProfileError } = await admin.from("user_profiles").upsert({
      id: user.id,
      role,
      active_mode: role,
      full_name: resolvedFullName,
      terms_accepted_at: new Date().toISOString(),
      privacy_accepted_at: new Date().toISOString(),
      marketing_opt_in: marketingOptIn,
      consent_version: LEGAL_VERSION,
    }, { onConflict: "id" });
    if (ssoProfileError) {
      console.error("[SignUp][SSO] Error upserting user_profiles:", ssoProfileError);
    }

    if (role === "institution") {
      // El trigger de alta (handle_new_user) siempre crea antes un
      // faculty_profiles por defecto, porque hasta este momento no sabíamos
      // que el usuario iba a elegir institución. Se retira: si se deja, es
      // un perfil docente vacío y huérfano que nadie va a completar nunca.
      await admin.from("faculty_profiles").delete().eq("id", user.id);

      const resolvedInstitutionName = institutionName?.trim() || resolvedFullName;
      const { error: ssoInstitutionError } = await admin.from("institutions").upsert({
        id: user.id,
        user_id: user.id,
        name: resolvedInstitutionName,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (ssoInstitutionError) {
        console.error("[SignUp][SSO] Error upserting institutions:", ssoInstitutionError);
      }

      sendWelcomeEmail(user.email!, resolvedFullName, "institution", resolvedInstitutionName, locale).catch(e =>
        console.error("[SignUp][SSO] Welcome email failed:", e)
      );
    } else {
      // Google ya verificó el email — no hace falta el paso de activación
      // por token que sí usa el alta con contraseña. Sin este UPDATE, el
      // perfil se queda en 'pendiente_verificacion' (el valor por defecto
      // que puso el trigger) y el usuario, en cuanto termine el wizard,
      // choca con la puerta de /app/faculty que pide activar por email.
      const { error: ssoFacultyError } = await admin
        .from("faculty_profiles")
        .update({ estado_perfil: "incompleto" })
        .eq("id", user.id);
      if (ssoFacultyError) {
        console.error("[SignUp][SSO] Error updating faculty_profiles:", ssoFacultyError);
      }

      if (referralCodeSSO) {
        await attributeReferral(admin, user.id, referralCodeSSO).catch(e =>
          console.warn("[SignUp][SSO] referral attribution failed:", e)
        );
      }
    }

    // Marca que ya eligió rol — así /auth/callback no lo vuelve a mandar
    // aquí en el próximo login con Google.
    await supabase.auth.updateUser({ data: { sso_role_confirmed: true, locale } });

    notifyAdminNewRegistration({
      role,
      name: resolvedFullName,
      email: user.email ?? "—",
      institutionName: role === "institution" ? (institutionName?.trim() || resolvedFullName) : null,
    }).catch(e => console.warn("[SignUp][SSO] Admin notification failed:", e));

    const ssoDestination =
      (role === "institution" ? "/app/institution" : "/app/faculty/onboarding") +
      "?fm_signup=" + role;
    revalidatePath(ssoDestination);
    redirect(ssoDestination);
  } else {
    const termsAccepted = formData.get("terms_accepted") === "on";
    const privacyAccepted = formData.get("privacy_accepted") === "on";
    const marketingOptIn = formData.get("marketing_opt_in") === "on";

    if (!termsAccepted || !privacyAccepted) {
      return { error: t(locale, "Debes aceptar los términos y la política de privacidad.") };
    }

    if (!email || !password || !fullName) {
      return { error: t(locale, "Por favor completa todos los campos requeridos.") };
    }

    if (!(await rateLimit("signup", 8, 3600))) {
      return { error: t(locale, "Demasiados intentos desde tu conexión. Inténtalo de nuevo en un rato.") };
    }

    // El cliente ya exige 8 caracteres mínimo, pero un POST directo al
    // servidor lo saltaba — solo se comprobaba que password no estuviera
    // vacío.
    if (password.length < 8) {
      return { error: t(locale, "La contraseña debe tener al menos 8 caracteres.") };
    }

    // Use admin client to create user already confirmed — no email verification needed
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role,
        institution_name: institutionName || null,
        terms_accepted: true,
        privacy_accepted: true,
        marketing_opt_in: marketingOptIn,
        consent_version: LEGAL_VERSION,
        locale,
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("already been registered") ||
          error.message.toLowerCase().includes("user already") ||
          error.message.toLowerCase().includes("email address is already") ||
          error.message.toLowerCase().includes("email already exists")) {
        return { error: t(locale, "Este correo electrónico ya está registrado. Por favor, accede con tu cuenta existente.") };
      }
      return { error: error.message };
    }

    if (!data.user) {
      return { error: t(locale, "No se pudo crear la cuenta. Inténtalo de nuevo.") };
    }

    // Ensure user_profiles and faculty_profiles records exist
    // (database trigger may not be set up, so we do it explicitly)
    const { error: userProfileError } = await admin.from("user_profiles").upsert({
      id: data.user.id,
      role,
      active_mode: role,
      full_name: fullName,
      terms_accepted_at: new Date().toISOString(),
      privacy_accepted_at: new Date().toISOString(),
      marketing_opt_in: marketingOptIn,
      consent_version: LEGAL_VERSION,
    }, { onConflict: "id" });
    if (userProfileError) {
      console.error("[SignUp] Error upserting user_profiles:", userProfileError);
    }

    if (role === "faculty") {
      const { error: facultyProfileError } = await admin.from("faculty_profiles").upsert({
        id: data.user.id,
        user_id: data.user.id,
        visibility: "public",
        is_active: true,
        is_verified: false,
        onboarding_status: "not_started",
        onboarding_step: 0,
        estado_perfil: "pendiente_verificacion",
      }, { onConflict: "id" });
      if (facultyProfileError) {
        console.error("[SignUp] Error upserting faculty_profiles:", facultyProfileError);
      }

      if (referralCode) {
        await attributeReferral(admin, data.user.id, referralCode).catch(e =>
          console.warn("[SignUp] referral attribution failed:", e)
        );
      }

      // Generate activation token and send confirmation email
      const { token, hash } = generateToken();
      const expiresAt = getTokenExpiry();

      const { error: activationTokenError } = await admin.from("activation_tokens").insert({
        user_id: data.user.id,
        token_hash: hash,
        expires_at: expiresAt,
        used: false,
      });
      if (activationTokenError) {
        console.error("[SignUp] Error inserting activation_tokens:", activationTokenError);
      }

      const origin =
        process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
        "https://www.facultymatch.app";
      const activationLink = `${origin}${localizedHref("/auth/activar", locale)}?token=${token}`;

      sendActivationEmail(email, fullName, activationLink, locale).catch(e =>
        console.error("[SignUp] Activation email failed:", e)
      );
    } else if (role === "institution") {
      const { error: institutionError } = await admin.from("institutions").upsert({
        id: data.user.id,
        user_id: data.user.id,
        name: institutionName || fullName,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (institutionError) {
        console.error("[SignUp] Error upserting institutions:", institutionError);
      }
    }

    // Auto-login with the newly created confirmed account
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      console.error("[SignUp] Auto-login failed:", signInError.message);
      return redirect(`${localizedHref("/login", locale)}?message=${t(locale, "¡Cuenta creada! Accede con tu correo y contraseña.")}`);
    }

    // Email de bienvenida — solo instituciones (se activan al momento, sin
    // paso de verificación). Para faculty, el email de activación de arriba
    // ya es la bienvenida; enviar además "tu perfil está activo" a la vez
    // que "activa tu cuenta" es contradictorio y venía del flujo antiguo
    // previo a estado_perfil. La bienvenida real de faculty es la propia
    // pantalla de onboarding tras activar.
    if (role === "institution") {
      sendWelcomeEmail(email, fullName, role, institutionName || fullName, locale).catch(e =>
        console.error("[SignUp] Welcome email failed:", e)
      );
    }

    // Notify admin of new registration
    notifyAdminNewRegistration({
      role,
      name: fullName,
      email,
      institutionName: role === 'institution' ? institutionName : null,
    }).catch(e => console.warn("[SignUp] Admin notification failed:", e));
  }

  // Redirect to the correct page — redirect() in server actions ensures
  // session cookies set by signInWithPassword() are included in the response.
  // revalidatePath forces a fresh render of the destination — right after
  // auto-login, Next's router cache can otherwise serve a copy of the page
  // fetched before the session existed, showing blank content until a
  // manual reload.
  const checkEmail = localizedHref("/auth/verificar-email", locale);
  if (role === "faculty") {
    revalidatePath(checkEmail);
    redirect(checkEmail + "?email=" + encodeURIComponent(email) + "&fm_signup=faculty");
  } else if (role === "institution") {
    revalidatePath("/app/institution");
    redirect("/app/institution?fm_signup=institution");
  }
  redirect(checkEmail + "?email=" + encodeURIComponent(email) + "&fm_signup=faculty");
}

export async function updateEmail(formData: FormData) {
  const newEmail = formData.get("newEmail") as string;
  const locale = await getRequestLocale();
  if (!newEmail?.trim()) return { error: t(locale, "Introduce un correo válido.") };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ email: newEmail });
  if (error) return { error: error.message };
  return { success: t(locale, "Hemos enviado un email de confirmación a la nueva dirección.") };
}

export async function updatePassword(formData: FormData) {
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;
  const locale = await getRequestLocale();
  if (!newPassword || newPassword.length < 8) return { error: t(locale, "La contraseña debe tener al menos 8 caracteres.") };
  if (newPassword !== confirmPassword) return { error: t(locale, "Las contraseñas no coinciden.") };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };
  return { success: t(locale, "Contraseña actualizada correctamente.") };
}

export const signOut = async () => {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return redirect("/");
};

export async function signInWithSSO(
  provider: 'google' | 'azure',
  next?: string,
  extra?: { ref?: string; intent?: string; lang?: string }
) {
  const supabase = await createClient();

  // Always use the canonical production URL to avoid vercel.app redirect mismatches
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
    || 'https://www.facultymatch.app';
  const redirectTo = new URL(`${siteUrl}/auth/callback`);

  if (next) {
    redirectTo.searchParams.set("next", next);
  }
  // El código de referido y la intención (docente/institución) del CTA de
  // origen no viajan en user_metadata como en el alta por email — Google no
  // los conoce. Van en la URL de vuelta para que /auth/callback los recoja
  // y se los pase a /auth/completar-registro.
  if (extra?.ref) redirectTo.searchParams.set("ref", extra.ref);
  if (extra?.intent) redirectTo.searchParams.set("intent", extra.intent);
  if (extra?.lang) redirectTo.searchParams.set("lang", extra.lang);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: redirectTo.toString(),
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Return the URL so the client can redirect (server actions can't redirect for OAuth)
  return { url: data.url };
}

export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const next = formData.get("next") as string;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  // If an explicit next destination was provided, use it
  if (next && next.startsWith("/")) {
    redirect(next);
  }

  // Otherwise redirect based on role
  const userId = data.user?.id;
  if (userId) {
    // Use admin client to bypass recursive RLS on user_profiles
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("user_profiles")
      .select("role, onboarding_completed")
      .eq("id", userId)
      .maybeSingle();

    if (!profile?.role) {
      redirect("/app/faculty");
    } else if (profile.role === "faculty") {
      redirect("/app/faculty");
    } else if (profile.role === "institution") {
      redirect("/app/institution");
    } else if (profile.role === "admin" || profile.role === "super_admin") {
      redirect("/control");
    }
  }

  redirect("/app/faculty");
}

export async function contactFaculty(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autenticado' };

  const facultyId = formData.get("facultyId") as string;
  const institutionId = formData.get("institutionId") as string;
  const message = formData.get("message") as string;
  const reason = formData.get("reason") as string;
  const modality = formData.get("modality") as string;
  const dates = formData.get("dates") as string;
  const contractType = formData.get("contract_type") as string;
  // Respuesta a un docente que mostró interés en una propuesta: no gasta contacto.
  const opportunityId = ((formData.get("opportunityId") as string) || "").trim();

  if (!institutionId || !facultyId) {
    return { error: 'Datos incompletos para crear el contacto' };
  }

  // Use admin client to bypass RLS — institution is authenticated and IDs are validated
  const supabaseAdmin = createAdminClient();

  // Verify the caller actually owns this institution — previously any
  // authenticated user could pass an arbitrary institutionId in the form
  // and the contact would be created "from" an institution they don't
  // control (no ownership check existed at all).
  const { data: callerInstitution } = await supabaseAdmin
    .from('institutions')
    .select('id, status')
    .eq('id', institutionId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!callerInstitution) {
    return { error: 'No autorizado' };
  }
  if (callerInstitution.status === 'blocked') {
    return { error: 'Tu cuenta de institución está suspendida.' };
  }

  // Enforce the plan's monthly contact limit server-side — the UI's
  // "usedContacts < limit" check only disabled the button; nothing stopped
  // a direct call to this action once the limit was reached.
  const { data: contactPlanProfile } = await supabaseAdmin
    .from('user_profiles')
    .select('plan, subscription_status')
    .eq('id', user.id)
    .maybeSingle();
  const contactSubActive = contactPlanProfile?.subscription_status === 'active' || contactPlanProfile?.subscription_status === 'trialing';
  const isContactPro = contactPlanProfile?.plan === 'institution-pro' && contactSubActive;
  let contactMonthlyLimit: number | null = isContactPro ? null : 5;

  if (opportunityId) {
    const [{ data: opp }, { data: interest }, { data: previous }] = await Promise.all([
      supabaseAdmin.from('opportunities').select('id, institution_id').eq('id', opportunityId).maybeSingle(),
      supabaseAdmin.from('opportunity_interests').select('id').eq('opportunity_id', opportunityId).eq('faculty_id', facultyId).maybeSingle(),
      supabaseAdmin.from('contacts').select('id').eq('opportunity_id', opportunityId).eq('faculty_id', facultyId).maybeSingle(),
    ]);
    if (!opp || opp.institution_id !== institutionId || !interest) return { error: 'No autorizado' };
    if (previous) return { error: 'Ya has respondido a este docente desde esta propuesta.' };
    contactMonthlyLimit = null; // gratuito
  }

  if (contactMonthlyLimit !== null) {
    const now = new Date();
    const monthStart = `${now.toISOString().slice(0, 7)}-01`;
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10);
    const { count: contactsThisMonth } = await supabaseAdmin
      .from('contacts')
      .select('*', { count: 'exact', head: true })
      .eq('institution_id', institutionId)
      .is('opportunity_id', null)
      .gte('created_at', monthStart)
      .lt('created_at', nextMonth);
    if ((contactsThisMonth ?? 0) >= contactMonthlyLimit) {
      return { error: 'Has alcanzado el límite de contactos de tu plan este mes.' };
    }
  }

  const { error } = await supabaseAdmin.from("contacts").insert({
    faculty_id: facultyId,
    institution_id: institutionId,
    message,
    subject: reason,
    modality,
    dates,
    contract_type: contractType || null,
    status: 'pending',
    ...(opportunityId ? { opportunity_id: opportunityId } : {}),
  });

  if (error) {
    return { error: error.message };
  }

  // Obtener datos del docente y la institución para el email
  // facultyId is faculty_profiles.id — need to look up the auth user via user_id
  const { data: facultyProfile } = await supabaseAdmin
    .from('faculty_profiles')
    .select('user_id, notify_new_offers')
    .eq('id', facultyId)
    .maybeSingle();

  const { data: facultyUser } = facultyProfile ? await supabaseAdmin
    .from('user_profiles')
    .select('full_name')
    .eq('id', facultyProfile.user_id)
    .single() : { data: null };

  const { data: institutionData } = await supabaseAdmin
    .from('institutions')
    .select('name')
    .eq('id', institutionId)
    .single();

  // Email al docente notificándole del contacto — respeta su preferencia
  // de "nuevas ofertas" (activada por defecto)
  if (facultyUser && facultyProfile && facultyProfile.notify_new_offers !== false) {
    const { data: facultyAuth } = await supabaseAdmin.auth.admin.getUserById(facultyProfile.user_id);
    if (facultyAuth?.user?.email) {
      try {
        const en = userLocale(facultyAuth.user) === "en";
        await resend.emails.send({
          from: FROM,
          to: [facultyAuth.user.email],
          subject: en ? mailEn.contactSubject(institutionData?.name) : `📬 ${institutionData?.name || 'Una institución'} quiere contactarte en FacultyMatch`,
          html: en ? mailEn.contactEmail({ name: facultyUser.full_name || "there", institution: institutionData?.name, reason, contractType, modality, dates, message }) : `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:40px 16px;">
              <div style="background:#0D2240;border-radius:12px 12px 0 0;padding:24px 40px;text-align:center;">
                <img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;"><span style="color:#fff;font-size:20px;font-weight:900;vertical-align:middle;">facultymatch</span>
              </div>
              <div style="background:#fff;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:none;padding:40px;">
                <h1 style="color:#0D2240;font-size:24px;margin:0 0 8px;">
                  Tienes un nuevo contacto
                </h1>
                <p style="color:#64748b;font-size:16px;margin:0 0 24px;">
                  Hola ${facultyUser.full_name || 'docente'},
                  <strong style="color:#0D2240;">${institutionData?.name || 'Una institución'}</strong>
                  quiere ponerse en contacto contigo a través de FacultyMatch.
                </p>
                <div style="background:#f1f5f9;border-radius:8px;padding:20px;margin-bottom:24px;">
                  <p style="margin:0 0 8px;font-size:14px;color:#64748b;">
                    <strong>Tipo de colaboración:</strong> ${reason || 'No especificado'}
                  </p>
                  ${contractType ? `<p style="margin:0 0 8px;font-size:14px;color:#64748b;"><strong>Tipo de contrato:</strong> ${contractType}</p>` : ''}
                  <p style="margin:0 0 8px;font-size:14px;color:#64748b;">
                    <strong>Modalidad:</strong> ${modality || 'No especificada'}
                  </p>
                  ${dates ? `<p style="margin:0 0 8px;font-size:14px;color:#64748b;"><strong>Fechas:</strong> ${dates}</p>` : ''}
                  ${message ? `<p style="margin:0;font-size:14px;color:#64748b;"><strong>Mensaje:</strong> ${message}</p>` : ''}
                </div>
                <a href="https://www.facultymatch.app/app/faculty"
                   style="display:inline-block;background:#1B4FD8;color:#fff;
                          padding:14px 28px;border-radius:8px;font-weight:700;
                          text-decoration:none;font-size:16px;">
                  Ver el contacto en mi dashboard →
                </a>
                <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;">
                  FacultyMatch · <a href="https://www.facultymatch.app" style="color:#94a3b8;">www.facultymatch.app</a>
                </p>
              </div>
            </div>
          `,
        });
      } catch (emailErr) {
        console.warn('[contactFaculty] Email to faculty failed:', emailErr);
      }
    }
  }

  // Email interno de alerta al equipo
  try {
    await resend.emails.send({
      from: FROM,
      to: ['support@facultymatch.app'],
      subject: `🔔 Nuevo contacto: ${institutionData?.name} → ${facultyUser?.full_name}`,
      html: `<p>Nueva solicitud de contacto.<br>
             Institución: ${institutionData?.name}<br>
             Docente ID: ${facultyId}<br>
             Motivo: ${reason}<br>
             Mensaje: ${message}</p>`,
    });
  } catch (e) {
    console.warn('[contactFaculty] Internal alert email failed:', e);
  }

  revalidatePath("/app/institution/contacts");
  return { success: true };
}

export async function replyToContact(contactId: string, replyMessage: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autenticado' };

  const admin = createAdminClient();

  // Get contact record + institution + faculty info
  const { data: contact } = await admin
    .from('contacts')
    .select('*, institution:institutions(id, name, contact_email, user_id)')
    .eq('id', contactId)
    .single();

  if (!contact) return { error: 'Solicitud no encontrada' };

  // Verify the faculty owns this contact request
  const { data: fp } = await admin
    .from('faculty_profiles')
    .select('id, user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!fp || contact.faculty_id !== fp.id) return { error: 'No autorizado' };

  // Append follow-up atomically and mark as replied (avoids losing messages
  // sent near-simultaneously via a read-modify-write race)
  const newFollowUp = {
    sender: "faculty",
    message: replyMessage,
    created_at: new Date().toISOString()
  };

  const { error: appendError } = await admin.rpc('append_contact_follow_up', {
    p_contact_id: contactId,
    p_follow_up: newFollowUp,
    p_status: 'replied',
    p_reply_message: replyMessage,
    p_set_replied_at: true,
  });
  if (appendError) return { error: 'No se pudo enviar la respuesta' };

  // Get faculty name
  const { data: facultyUser } = await admin.from('user_profiles').select('full_name').eq('id', user.id).single();
  const facultyName = facultyUser?.full_name || 'El docente';

  // Get institution email
  const inst = contact.institution as any;
  const { data: instAuth } = inst?.user_id ? await admin.auth.admin.getUserById(inst.user_id) : { data: null };
  const institutionEmail: string | null = inst?.contact_email || instAuth?.user?.email || null;
  const en = userLocale(instAuth?.user) === "en";

  if (institutionEmail) {
    try {
      await resend.emails.send({
        from: FROM,
        to: [institutionEmail],
        subject: en ? mailEn.replySubject(facultyUser?.full_name || "A faculty member") : `💬 ${facultyName} ha respondido a tu solicitud en FacultyMatch`,
        html: en ? mailEn.replyEmail(facultyUser?.full_name || "A faculty member", replyMessage) : `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:40px 16px;">
            <div style="background:#0D2240;border-radius:12px 12px 0 0;padding:24px 40px;text-align:center;">
              <img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;"><span style="color:#fff;font-size:20px;font-weight:900;vertical-align:middle;">facultymatch</span>
            </div>
            <div style="background:#fff;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:none;padding:40px;">
              <h1 style="color:#0D2240;font-size:22px;margin:0 0 8px;">Has recibido una respuesta</h1>
              <p style="color:#64748b;font-size:15px;margin:0 0 24px;">
                <strong style="color:#0D2240;">${facultyName}</strong> ha respondido a tu solicitud de contacto.
              </p>
              <div style="background:#f1f5f9;border-radius:8px;padding:20px;margin-bottom:24px;border-left:3px solid #1B4FD8;">
                <p style="margin:0;font-size:14px;color:#0D2240;line-height:1.7;">${replyMessage.replace(/\n/g, '<br>')}</p>
              </div>
              <a href="https://www.facultymatch.app/app/institution/contacts"
                 style="display:inline-block;background:#1B4FD8;color:#fff;padding:14px 28px;border-radius:8px;font-weight:700;text-decoration:none;font-size:15px;">
                Ver en mi panel →
              </a>
              <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;">
                FacultyMatch · <a href="https://www.facultymatch.app" style="color:#94a3b8;">www.facultymatch.app</a>
              </p>
            </div>
          </div>
        `,
      });
    } catch (e) {
      console.warn('[replyToContact] Email failed:', e);
    }
  }

  revalidatePath('/app/faculty/requests');
  return { success: true };
}

export async function toggleFavorite(facultyId: string, institutionId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autenticado' };

  // Use admin to bypass RLS (institution_id ≠ auth.uid() — it's the institution record ID)
  // Validate ownership first: the institutionId must belong to this user
  const admin = createAdminClient();
  const { data: ownedInstitution } = await admin
    .from("institutions")
    .select("id")
    .eq("id", institutionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!ownedInstitution) return { error: 'No autorizado' };

  const { data: existing } = await admin
    .from("favorites")
    .select("id")
    .eq("faculty_id", facultyId)
    .eq("institution_id", institutionId)
    .maybeSingle();

  if (existing) {
    const { error } = await admin
      .from("favorites")
      .delete()
      .eq("id", existing.id);
    if (error) return { error: error.message };
    revalidatePath("/app/institution/favorites");
    return { success: true, action: 'removed' };
  } else {
    const { error } = await admin
      .from("favorites")
      .insert({
        faculty_id: facultyId,
        institution_id: institutionId
      });
    if (error) return { error: error.message };
    revalidatePath("/app/institution/favorites");
    return { success: true, action: 'added' };
  }
}

export async function switchActiveMode(formData: FormData) {
  const newMode = formData.get("mode") as "faculty" | "institution";
  if (!newMode) return;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("user_profiles").update({ active_mode: newMode }).eq("id", user.id);
  redirect(newMode === "faculty" ? "/app/faculty" : "/app/institution");
}
