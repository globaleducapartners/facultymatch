import { createClient } from '@/lib/supabase-server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { notifyAdminNewRegistration } from '@/lib/admin-alerts';
import { attributeReferral } from '@/lib/referrals';
import { asLocale, localizedHref } from '@/lib/i18n';

// Admin client — bypasses RLS for the profile-recovery/upsert writes below
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
    || 'https://www.facultymatch.app';

  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as 'signup' | 'recovery' | 'email' | 'magiclink' | null;
  const next = searchParams.get('next') ?? '/dashboard';
  // Idioma de la pantalla desde la que se salió (Google o recuperar contraseña).
  const lang = asLocale(searchParams.get('lang') ?? (next.startsWith('/en/') ? 'en' : 'es'));
  const loginError = `${localizedHref('/login', lang)}?error=Could not authenticate user`;

  const supabase = await createClient();

  // Step 1: Exchange code or token_hash for a session
  // Supabase can send either format depending on auth flow / project settings
  if (tokenHash && type) {
    // OTP / token_hash flow (doesn't require PKCE verifier)
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      console.error('[callback] verifyOtp error:', error.message);
      return NextResponse.redirect(new URL(loginError, origin).toString());
    }
  } else if (code) {
    // PKCE authorization code flow
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('[callback] exchangeCodeForSession error:', error.message);
      return NextResponse.redirect(new URL(loginError, origin).toString());
    }
  } else {
    return NextResponse.redirect(new URL(loginError, origin).toString());
  }

  // Step 2: Session is established — handle recovery redirect before anything else
  if (next && (next.startsWith('/update-password') || next.startsWith('/en/update-password'))) {
    return NextResponse.redirect(new URL(localizedHref('/update-password', lang), origin).toString());
  }

  // Step 3: Get authenticated user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL(loginError, origin).toString());
  }

  // Step 3b: Google/Azure sign-in that hasn't picked a role yet — Google no
  // manda si es docente o institución, así que a la primera vez (y solo la
  // primera) lo mandamos a elegirlo. El alta por email siempre trae
  // user_metadata.role ya puesto desde signUp(), así que esto nunca la
  // afecta (provider === 'email' la salta directamente).
  const provider = user.app_metadata?.provider;
  if (provider && provider !== 'email' && !user.user_metadata?.sso_role_confirmed) {
    const completeUrl = new URL(localizedHref('/auth/completar-registro', lang), origin);
    const ref = searchParams.get('ref');
    const intent = searchParams.get('intent');
    if (ref) completeUrl.searchParams.set('ref', ref);
    if (intent) completeUrl.searchParams.set('intent', intent);
    return NextResponse.redirect(completeUrl.toString());
  }

  // Step 4: For institution users — ensure institutions record exists (from signup metadata)
  if (user.user_metadata?.role === 'institution') {
    try {
      const { data: existingInst } = await supabaseAdmin
        .from('institutions')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!existingInst) {
        const meta = user.user_metadata;
        const cityCountry = [meta.city, meta.country].filter(Boolean).join(', ');
        await supabaseAdmin.from('institutions').insert({
          user_id: user.id,
          name: meta.institution_name
            || `${meta.first_name || ''} ${meta.last_name || ''}`.trim()
            || user.email?.split('@')[0]
            || 'Mi Institución',
          institution_type: meta.institution_type ?? null,
          type: meta.institution_type ?? null,
          country: meta.country ?? null,
          city: meta.city ?? null,
          location: cityCountry || null,
          website: meta.website ?? null,
          phone: meta.phone ?? null,
          contact_email: user.email ?? null,
          status: 'active',
        });
      }
    } catch (e) {
      console.warn('[callback] institution record creation failed:', e);
    }
  }

  // Step 4b: Save referral code for faculty users who registered via a referral link
  // (solo aplica al flujo SSO — el registro normal con email/contraseña no pasa
  // por este callback, ver attributeReferral() en auth/actions.ts signUp())
  if (user.user_metadata?.role === 'faculty' && user.user_metadata?.referral_code) {
    await attributeReferral(supabaseAdmin, user.id, user.user_metadata.referral_code).catch(e =>
      console.warn('[callback] referral code save failed:', e)
    );
  }

  // Step 5: Determine destination
  let { data: profile } = await supabase
    .from('user_profiles')
    .select('role, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle();

  // Recovery: if the DB trigger failed silently, rebuild profile from user metadata
  if (!profile?.role && user.user_metadata?.role) {
    try {
      await supabaseAdmin.from('user_profiles').upsert({
        id: user.id,
        role: user.user_metadata.role,
        active_mode: user.user_metadata.role,
        full_name: user.user_metadata.full_name || user.email?.split('@')[0],
        onboarding_completed: user.user_metadata.onboarding_completed === true,
        terms_accepted_at: user.user_metadata.terms_accepted ? new Date().toISOString() : null,
        privacy_accepted_at: user.user_metadata.privacy_accepted ? new Date().toISOString() : null,
        marketing_opt_in: user.user_metadata.marketing_opt_in ?? false,
        consent_version: user.user_metadata.consent_version ?? 'v1',
      }, { onConflict: 'id' });

      // Also ensure faculty_profiles row exists for faculty users
      if (user.user_metadata.role === 'faculty') {
        await supabaseAdmin.from('faculty_profiles').upsert({
          user_id: user.id,
          visibility: 'public',
          is_active: true,
          is_verified: false,
          faculty_areas: user.user_metadata.knowledge_areas ?? [],
          availability: user.user_metadata.availability ?? null,
          modalities: user.user_metadata.modalities ?? [],
          linkedin_url: user.user_metadata.linkedin_url ?? null,
        }, { onConflict: 'user_id' });
      } else if (user.user_metadata.role === 'institution') {
        const meta = user.user_metadata;
        const cityCountry = [meta.city, meta.country].filter(Boolean).join(', ');
        await supabaseAdmin.from('institutions').upsert({
          user_id: user.id,
          name: meta.institution_name || meta.full_name || user.email?.split('@')[0],
          institution_type: meta.institution_type ?? null,
          type: meta.institution_type ?? null,
          country: meta.country ?? null,
          city: meta.city ?? null,
          location: cityCountry || null,
          website: meta.website ?? null,
          phone: meta.phone ?? null,
          contact_email: user.email ?? null,
          status: 'active',
        }, { onConflict: 'user_id' });
      }

      // Refetch profile with recovered data
      const { data: recovered } = await supabase
        .from('user_profiles')
        .select('role, onboarding_completed')
        .eq('id', user.id)
        .single();
      profile = recovered;
    } catch (e) {
      console.warn('[callback] profile recovery failed:', e);
    }
  }

  // Notify admin on new registrations (signup type only, not login)
  if (type === 'signup' || searchParams.get('type') === 'signup') {
    const role = profile?.role ?? user.user_metadata?.role ?? 'faculty';
    const userName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Nuevo usuario';
    notifyAdminNewRegistration({
      role,
      name: userName,
      email: user.email ?? '—',
      institutionName: user.user_metadata?.institution_name ?? null,
    }).catch(() => { /* graceful fail — never block auth flow */ });
  }

  // Always use role-based routing — send users to the right dashboard
  let destination: string;
  if (!profile?.role) {
    destination = '/app/faculty';
  } else if (profile.role === 'faculty') {
    destination = '/app/faculty';
  } else if (profile.role === 'institution') {
    destination = '/app/institution';
  } else if (profile.role === 'admin' || profile.role === 'super_admin') {
    destination = '/control';
  } else {
    // Explicit next param for special cases (e.g. /update-password already handled above)
    destination = next !== '/dashboard' ? next : '/app/faculty';
  }

  return NextResponse.redirect(new URL(destination, origin).toString());
}
