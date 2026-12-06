// Correos automáticos en inglés (americano), para las cuentas registradas desde
// la web en inglés. Los textos en español siguen donde estaban; aquí solo vive
// la versión inglesa de cada uno.
import { baseTemplate, COLORS } from "./templates";

const SITE = "https://www.facultymatch.app";
const NAVY = "#0D2240";
const BLUE = "#1B4FD8";
const ORANGE = "#FF6A1A";

export const usDate = (value: string | number | Date) =>
  new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

// ─── Piezas comunes ─────────────────────────────────────────────────────────
const card = (content: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;max-width:600px;">
  <tr><td style="background:${NAVY};padding:28px 40px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:900;letter-spacing:1px;"><img src="${SITE}/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
  </td></tr>
  <tr><td style="padding:40px;">${content}</td></tr>
  <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:12px;color:#94a3b8;">FacultyMatch · <a href="${SITE}" style="color:#94a3b8;">www.facultymatch.app</a></p>
    <p style="margin:4px 0 0;font-size:11px;color:#cbd5e1;">Grupo Global Educa SL · support@facultymatch.app</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

const title = (text: string) => `<h1 style="margin:0 0 16px;color:${NAVY};font-size:24px;font-weight:900;line-height:1.3;">${text}</h1>`;
const para = (text: string) => `<p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">${text}</p>`;
const note = (text: string) => `<p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">${text}</p>`;
const button = (href: string, label: string, color = BLUE) =>
  `<div style="text-align:center;margin:0 0 24px;"><a href="${href}" style="display:inline-block;background:${color};color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">${label} &rarr;</a></div>`;
const box = (inner: string, bg = "#eff6ff", border = "#bfdbfe") =>
  `<div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:20px 24px;margin-bottom:24px;">${inner}</div>`;
const boxTitle = (text: string, color = "#1d4ed8") =>
  `<p style="margin:0 0 8px;font-weight:900;color:${color};font-size:13px;text-transform:uppercase;letter-spacing:1px;">${text}</p>`;
const list = (items: string[], color = "#475569") =>
  `<ul style="margin:0;padding:0 0 0 20px;color:${color};font-size:14px;line-height:2;">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const help = () => note(`Questions? Write to <a href="mailto:support@facultymatch.app" style="color:${BLUE};">support@facultymatch.app</a>`);

// ─── Alta y activación ──────────────────────────────────────────────────────
const step = (n: number, heading: string, text: string) =>
  `<div class="step"><div class="step-num">${n}</div><div class="step-text"><span class="step-title">${heading}</span><br>${text}</div></div>`;

export const activationSubject = (name: string) => `Welcome to FacultyMatch, ${name}! Activate your account`;
export const activationEmail = (name: string, link: string) => baseTemplate(`
  <div class="greeting">Activate your account, ${name}</div>
  <p class="body-text">Your FacultyMatch account has been created. Just one step left: confirm your email address so you can start building your profile and connect with universities around the world.</p>
  <div class="cta-box">
    <div class="cta-label">Next step</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Click the button to activate your account and open the profile setup.</p>
    <a href="${link}" class="button">Activate my account &rarr;</a>
  </div>
  <div class="steps">
    ${step(1, "Confirm your email", "Click the link above to verify your email address.")}
    ${step(2, "Complete your profile", "Add your academic background, experience and preferences in a few minutes.")}
    ${step(3, "Start getting requests", "Once verified, your profile is visible to verified institutions around the world.")}
  </div>
  <p class="body-text" style="font-size:13px;color:#94a3b8;">This link expires in 24 hours. If you didn't request this account, you can ignore this email.</p>
  <div class="divider"></div>
  <p class="small">If the button doesn't work, copy this link into your browser:</p>
  <p class="link-text">${link}</p>
`, "en");

const social = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;margin:4px 4px;padding:10px 18px;border:1px solid #D8E2EF;border-radius:10px;color:${NAVY};font-size:13px;font-weight:700;text-decoration:none;background:#fff;">${label}</a>`;

export const facultyWelcomeSubject = (name: string) => `Welcome to FacultyMatch, ${name}: how it works and how to make the most of it`;
export const facultyWelcomeEmail = (name: string) => baseTemplate(`
  <div class="greeting">Welcome to FacultyMatch, ${name}</div>
  <p class="body-text">Your account is now active. FacultyMatch is the talent directory for higher education where a person on our team reviews every profile. That way institutions find who they're really looking for, and you show up with a badge that stands out.</p>
  <div class="cta-box">
    <div class="cta-label">Next step</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Complete your profile in a few minutes. You can upload your résumé or fill it in yourself.</p>
    <a href="${SITE}/app/faculty/onboarding" class="button">Complete my profile &rarr;</a>
  </div>
  <div class="steps">
    ${step(1, "Create your profile", "Education, areas of expertise, languages and teaching experience. What matters to an institution, on a single page.")}
    ${step(2, "We verify it", "A person on our team reviews your profile. Once it's approved, you'll get your verified profile badge.")}
    ${step(3, "They find you", "Institutions filter by field, language and availability. You decide who sees your profile, and you can block any institution.")}
  </div>
  <div class="divider"></div>
  <p class="greeting" style="font-size:18px;margin-bottom:8px;">Join the community</p>
  <p class="body-text">The more verified faculty and experts we are, the more valuable the directory is for everyone. Follow us for news, opportunities and content for people who teach and people who hire faculty.</p>
  <div style="text-align:center;margin:8px 0 22px;">
    ${social("https://www.linkedin.com/company/facultymatch", "Follow us on LinkedIn")}
    ${social("https://www.instagram.com/facultymatch.app/", "Follow us on Instagram")}
    ${social(`${SITE}/resources#newsletter`, "Newsletter (in Spanish)")}
  </div>
  <div class="step" style="display:block;"><div class="step-text"><span class="step-title">Resources for faculty</span><br>Guides, standards and analysis on academic hiring, in Spanish: <a href="${SITE}/resources" style="color:${COLORS.blue};font-weight:700;">see resources</a>.</div></div>
  <div class="step" style="display:block;"><div class="step-text"><span class="step-title">Invite colleagues</span><br>If you know faculty who would be a good fit, invite them from your dashboard: <a href="${SITE}/app/faculty/referrals" style="color:${COLORS.blue};font-weight:700;">invite and earn</a>.</div></div>
  <p class="body-text" style="margin-top:24px;">Questions? Reply to this email or write to support@facultymatch.app. We'll be happy to help.</p>
`, "en");

export const institutionWelcomeSubject = (institution?: string) => `Welcome to FacultyMatch: your institution account is ready`;
export const institutionWelcomeEmail = (name: string, institution: string) => baseTemplate(`
  <div class="greeting">Welcome to FacultyMatch, ${name}</div>
  <p class="body-text">We've activated the institutional account for <strong>${institution}</strong>. You can start exploring our pool of verified academic talent right away.</p>
  <div class="cta-box">
    <div class="cta-label">Start finding faculty</div>
    <p style="font-size:14px;color:#475569;margin:0 0 18px;">Open the profile search and filter by field, language and teaching format.</p>
    <a href="${SITE}/app/institution" class="button button-orange">Find faculty &rarr;</a>
  </div>
  <div class="steps">
    ${step(1, "Complete your institution profile", "Add your institution's name, logo and contact details.")}
    ${step(2, "Search and filter talent", "Browse the full directory with filters by field, language and teaching format.")}
    ${step(3, "Get in touch directly", "Send collaboration requests and save your favorite profiles.")}
  </div>
  <p class="body-text" style="margin-top:24px;">Thank you for trusting FacultyMatch to build an outstanding faculty at your institution.</p>
`, "en");

export const institutionUpdatedSubject = "Institution profile updated — FacultyMatch";
export const institutionUpdatedEmail = (institution: string) => card(
  title("Profile updated successfully") +
  para(`We've saved the changes to the profile of <strong style="color:${NAVY};">${institution}</strong>.`) +
  button(`${SITE}/app/institution`, "Go to my dashboard"),
);

// ─── Verificación de perfiles e instituciones ───────────────────────────────
export const profileApprovedSubject = "✅ Your FacultyMatch profile has been verified";
export const profileApprovedEmail = (name: string) => card(
  title(`Your profile has been verified, ${name}!`) +
  para(`We've reviewed your profile and it meets all our quality standards. You are now part of the <strong style="color:${NAVY};">FacultyMatch verified network</strong>.`) +
  box(boxTitle("What does this mean?") + list([
    "Your profile is now visible to verified institutions",
    "You can receive collaboration proposals directly",
    "You appear in institutions' search results",
  ], "#1e40af")) +
  button(`${SITE}/app/faculty`, "Go to my dashboard", ORANGE) +
  boxTitle("Next steps", NAVY) + list([
    "Complete your profile to 100% to appear first",
    "Keep your availability up to date",
    "Reply quickly to institutions that contact you",
  ]),
);

export const profileRejectedSubject = "About your application to FacultyMatch";
export const profileRejectedEmail = (name: string, reason: string) => card(
  title(`Hi ${name},`) +
  para("Thank you for signing up for FacultyMatch. We've reviewed your profile and, for now, we haven't been able to complete the verification.") +
  box(boxTitle("Reason", "#dc2626") + `<p style="margin:0;color:#991b1b;font-size:14px;line-height:1.6;">${reason}</p>`, "#fef2f2", "#fecaca") +
  para("This isn't final. You can update your profile with the correct information and our team will review it again.") +
  button(`${SITE}/app/faculty/profile`, "Improve my profile") +
  help(),
);

export const profileInfoSubject = "We need a bit more information — FacultyMatch";
export const profileInfoEmail = (name: string, message: string) => card(
  title(`Hi ${name},`) +
  para("We're reviewing your profile and need a bit more information to complete the verification.") +
  box(boxTitle("Information requested") + `<p style="margin:0;color:#1e40af;font-size:14px;line-height:1.6;">${message}</p>`) +
  button(`${SITE}/app/faculty/profile`, "Complete my profile", ORANGE) +
  help(),
);

export const institutionApprovedSubject = (name: string) => `✅ ${name} has been approved on FacultyMatch`;
export const institutionApprovedEmail = (name: string) => card(
  title(`${name} has been approved!`) +
  para(`We've reviewed your institution and it is now part of the <strong style="color:${NAVY};">FacultyMatch verified network</strong>.`) +
  box(boxTitle("What does this mean?") + list([
    "You can search for and contact verified faculty right away",
    "Your institution profile is now visible to faculty",
    "You have full access to the academic talent directory",
  ], "#1e40af")) +
  button(`${SITE}/app/institution`, "Go to the institution dashboard", ORANGE) +
  boxTitle("Recommended next steps", NAVY) + list([
    "Complete your institution profile to 100%",
    "Explore the directory of verified faculty",
    "Create your first candidate shortlist",
  ]) +
  help(),
);

export const institutionRejectedSubject = "About your FacultyMatch registration request";
export const institutionRejectedEmail = (name: string, reason: string) => card(
  para("Hello,") +
  para(`Thank you for registering <strong>${name}</strong> on FacultyMatch. We've reviewed the request and, for now, we can't approve it.`) +
  box(boxTitle("Reason", "#9a3412") + `<p style="margin:0;color:#7c2d12;font-size:14px;line-height:1.7;">${reason}</p>`, "#fff7ed", "#fed7aa") +
  boxTitle("To complete it", NAVY) + list([
    "Log back in to FacultyMatch with the account you registered with.",
    "Review and complete your institution's details in the dashboard.",
    "As soon as you save your changes, it goes back into our review queue automatically.",
  ]) +
  para("If you registered by mistake, or were looking for something else, just reply to this email and we'll point you in the right direction.") +
  button(`${SITE}/en/login`, "Complete my institution") +
  note(`Questions? Write to <a href="mailto:support@facultymatch.app" style="color:${BLUE};">support@facultymatch.app</a> or message us on WhatsApp at <a href="https://wa.me/34616684214" style="color:${BLUE};">+34 616 684 214</a>`),
);

// ─── Contactos ──────────────────────────────────────────────────────────────
const quote = (text: string) =>
  `<div style="background:#EFF6FF;border-left:3px solid ${BLUE};border-radius:0 8px 8px 0;padding:20px;margin-bottom:24px;"><p style="margin:0;font-size:14px;color:${NAVY};line-height:1.7;">${text.replace(/\n/g, "<br>")}</p></div>`;

export const contactSubject = (institution?: string) => `📬 ${institution || "An institution"} wants to contact you on FacultyMatch`;
export function contactEmail(d: { name: string; institution?: string; reason?: string; contractType?: string; modality?: string; dates?: string; message?: string }) {
  const row = (label: string, value: string) => `<p style="margin:0 0 8px;font-size:14px;color:#64748b;"><strong>${label}:</strong> ${value}</p>`;
  return card(
    title("You have a new contact request") +
    para(`Hi ${d.name}, <strong style="color:${NAVY};">${d.institution || "An institution"}</strong> wants to get in touch with you through FacultyMatch.`) +
    box(
      row("Type of collaboration", d.reason || "Not specified") +
      (d.contractType ? row("Type of contract", d.contractType) : "") +
      row("Format", d.modality || "Not specified") +
      (d.dates ? row("Dates", d.dates) : "") +
      (d.message ? row("Message", d.message) : ""),
      "#f1f5f9", "#e2e8f0",
    ) +
    button(`${SITE}/app/faculty`, "See the request in my dashboard"),
  );
}

export const followUpSubject = (institution?: string) => `💬 ${institution || "An institution"} sent you a follow-up on FacultyMatch`;
export const followUpEmail = (name: string, institution: string | undefined, message: string) => card(
  title(`New message from ${institution || "an institution"}`) +
  para(`Hi ${name}, you have a new follow-up message:`) +
  quote(message) +
  button(`${SITE}/app/faculty/requests`, "View in my dashboard"),
);

export const replySubject = (faculty: string) => `💬 ${faculty} replied to your request on FacultyMatch`;
export const replyEmail = (faculty: string, message: string) => card(
  title("You've received a reply") +
  para(`<strong style="color:${NAVY};">${faculty}</strong> replied to your contact request.`) +
  quote(message) +
  button(`${SITE}/app/institution/contacts`, "View in my dashboard"),
);

// ─── Invitaciones y premios ─────────────────────────────────────────────────
export const invitationSubject = (inviter: string) => `${inviter} invites you to join FacultyMatch`;
export const invitationEmail = (firstName: string, fullName: string, code: string, link: string) => card(
  title(`${firstName} invites you to join FacultyMatch`) +
  para(`<strong style="color:${NAVY};">${fullName}</strong> wants to connect you with leading educational institutions in the Spanish-speaking world.`) +
  box(boxTitle("Your welcome gift") +
    `<p style="margin:0;color:#1e40af;font-size:18px;font-weight:900;">1 month of professional access, free</p>
     <p style="margin:8px 0 0;color:#3b82f6;font-size:13px;">Priority profile, wider visibility and professional tools at no cost.</p>`) +
  button(link, "Join FacultyMatch", ORANGE) +
  note("When you activate the Professional plan, enter the code below at checkout to get your free month.") +
  `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;text-align:center;margin-top:20px;">
     <p style="margin:0 0 4px;color:#64748b;font-size:12px;">Link not working? Use this code when you sign up:</p>
     <p style="margin:0;font-family:monospace;font-size:18px;font-weight:900;color:${NAVY};letter-spacing:2px;">${code}</p>
   </div>`,
);

export const referralRewardSubject = "🏆 You've earned 1 year of Professional access! — FacultyMatch";
export const referralRewardEmail = (name: string) => card(
  title(`Congratulations, ${name}!`) +
  para(`10 colleagues signed up with your invitation and completed their profile verification. As a reward, we've activated <strong style="color:${NAVY};">1 year of Professional access</strong> on your account, at no cost.`) +
  button(`${SITE}/app/faculty`, "View my account", ORANGE),
);

export const referralExpirySubject = "Your month of professional access ends in 3 days — FacultyMatch";
export const referralExpiryEmail = (name: string) => card(
  title(`Your month of professional access ends in 3 days, ${name}`) +
  para("After that, your profile will no longer be hidden from unverified institutions. Activate your plan to stay in control.") +
  box(boxTitle("What happens if I don't activate my plan?", "#713f12") + list([
    "Your profile goes back to the Starter level",
    "You lose priority placement in searches",
    "Unverified institutions will be able to see your profile",
  ], "#713f12"), "#fef9c3", "#fde047") +
  button(`${SITE}/app/faculty/settings`, "Activate my plan now", ORANGE) +
  help(),
);

// ─── Recordatorios ──────────────────────────────────────────────────────────
export const profileReminderSubject = (name: string) => `${name}, institutions are reviewing profiles right now`;
export const profileReminderEmail = (name: string, completeness: number) => card(
  title(`${name}, your profile is ${completeness}% complete`) +
  para("Universities are reviewing profiles on FacultyMatch right now. Complete profiles get <strong>3 times more views</strong> than incomplete ones.") +
  box(boxTitle("What's missing from your profile?", "#9a3412") + list([
    "Professional headline and location", "Areas of expertise", "Languages you speak", "Teaching history", "Professional bio",
  ], "#c2410c"), "#fff7ed", "#fed7aa") +
  button(`${SITE}/app/faculty/profile`, "Complete my profile now") +
  note("Institutions can only contact faculty with a complete, verified profile."),
);

export const institutionIdleSubject = (name?: string | null) => `${name || "Hello"}, your faculty directory is waiting for you`;
export const institutionIdleEmail = (name?: string | null) => card(
  title(`${name || "Hello"}, you haven't run your first search yet`) +
  para("Your institutional account on FacultyMatch is ready, but you haven't searched for any profile yet. The directory already has verified faculty and experts ready to be contacted — filter by field, language, teaching format and availability.") +
  button(`${SITE}/app/institution/search`, "Run my first search") +
  note("Any questions about how it works? Reply to this email and we'll help you."),
);

export const reverificationSubject = (name: string) => `${name}, is your profile still up to date?`;
export const reverificationEmail = (name: string) => card(
  title(`${name}, it's been a year since we verified your profile`) +
  para("Profiles updated with your latest experience (new positions, publications, training) get more contacts from institutions. It's a good time to review yours and add whatever changed this year.") +
  button(`${SITE}/app/faculty/profile`, "Review my profile") +
  note("If you don't change anything, your profile stays just as active and verified."),
);

export const activationExpiredSubject = (name: string) => `${name}, your activation link has expired`;
export const activationExpiredEmail = (name: string, email: string) => card(
  title(`${name}, your account is still waiting to be activated`) +
  para("You signed up for FacultyMatch, but the activation link we sent you expired (links are valid for 24 hours) before you used it. Institutions can't see your profile yet — request a new link and in a minute you can pick up where you left off.") +
  button(`${SITE}/en/auth/verificar-email?email=${encodeURIComponent(email)}`, "Request a new link", ORANGE) +
  note("If you're no longer interested, you don't need to do anything — we won't email you about this again."),
);

export const digestSubject = (name: string) => `${name}, your week on FacultyMatch`;
export function digestEmail(name: string, views: number, contacts: number, favorites: number) {
  const stat = (n: number, one: string, many: string) =>
    `<div style="flex:1;min-width:110px;text-align:center;padding:16px 8px;background:#f8fafc;border-radius:12px;"><div style="font-size:28px;font-weight:900;color:${NAVY};">${n}</div><div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-top:2px;">${n === 1 ? one : many}</div></div>`;
  return card(
    title(`Your weekly summary, ${name}`) +
    para("Here's what happened with your profile over the last 7 days:") +
    `<div style="display:flex;gap:10px;margin-bottom:28px;flex-wrap:wrap;">${stat(views, "view", "views")}${stat(contacts, "contact", "contacts")}${stat(favorites, "favorite", "favorites")}</div>` +
    button(`${SITE}/app/faculty`, "View my profile") +
    note("You're receiving this because you turned on the weekly summary in your notification settings. You can turn it off at any time."),
  );
}

export const unansweredSubject = (name: string) => `${name}, you have a proposal waiting for a reply`;
export const unansweredEmail = (name: string, institution: string) => card(
  title(`${name}, ${institution} is still waiting for your reply`) +
  para("A few days ago you received a collaboration proposal through FacultyMatch and haven't replied yet. Even if you're not interested, answering (even just to decline) helps institutions keep trusting the directory.") +
  button(`${SITE}/app/faculty/requests`, "View the proposal"),
);

// ─── Suscripción ────────────────────────────────────────────────────────────
export const planActivatedSubject = "🎉 Professional plan activated — FacultyMatch";
export function planActivatedEmail(name: string, plan: string, periodEnd: string | null) {
  const isFaculty = plan === "faculty-pro";
  return card(
    title(`Professional plan activated, ${name}!`) +
    para("Your subscription is active. You now have full access to all of FacultyMatch's premium features.") +
    (periodEnd ? box(`<p style="margin:0;color:#1d4ed8;font-size:14px;font-weight:700;text-align:center;">Next renewal: <strong>${usDate(periodEnd)}</strong></p><p style="margin:4px 0 0;color:#64748b;font-size:12px;text-align:center;">We'll email you 7 days before.</p>`) : "") +
    box(boxTitle("Features unlocked", NAVY) + list(isFaculty
      ? ["Priority placement in searches", "Advanced statistics on profile views", "Preferred visibility with target institutions", "Priority email support"]
      : ["Unlimited faculty searches", "Direct contact with verified faculty", "Access to market reports", "Priority support"]), "#f8fafc", "#e2e8f0") +
    button(`${SITE}${isFaculty ? "/app/faculty" : "/app/institution"}`, "Go to my dashboard", ORANGE),
  );
}

export const renewalSubject = (days: number) => `⏰ Your Professional plan renews in ${days} days — FacultyMatch`;
export const renewalEmail = (name: string, days: number, date: string, amount: string) => card(
  title(`Your plan renews in ${days} days, ${name}`) +
  para(`Your Professional plan will renew automatically on <strong>${date}</strong> for <strong>${amount}</strong>.`) +
  box(boxTitle("Want to cancel or change something?", "#713f12") + `<p style="margin:0;color:#713f12;font-size:13px;">Write to <a href="mailto:support@facultymatch.app" style="color:#1d4ed8;">support@facultymatch.app</a> before the renewal date and we'll take care of it.</p>`, "#fef9c3", "#fde047") +
  button(`${SITE}/app/faculty`, "View my plan"),
);

export const cancellationSubject = "Your subscription has been canceled — FacultyMatch";
export const cancellationEmail = (name: string) => card(
  title(`Hi ${name}, your subscription has been canceled`) +
  para("We've processed the cancellation of your Professional plan. Your account stays active on the free plan — nothing has been deleted from your profile or your data.") +
  box(`<p style="margin:0;color:#475569;font-size:14px;">If this was a mistake, or you'd like to reactivate your plan later, you can do it anytime from your dashboard.</p>`, "#f8fafc", "#e2e8f0") +
  button(`${SITE}/app/faculty`, "Go to my dashboard"),
);

export const paymentFailedSubject = "⚠️ We couldn't charge your subscription — FacultyMatch";
export const paymentFailedEmail = (name: string, settingsPath: string) => card(
  title(`Hi ${name}, we couldn't charge your subscription`) +
  para("The payment for your Professional plan didn't go through — your card may have expired or your bank may have declined it. We'll retry automatically, but if the problem persists you could lose access to premium features.") +
  button(`${SITE}${settingsPath}`, "Update payment method"),
);

export const googleRoleSubject = (name: string) => `${name}, one last step to get into FacultyMatch`;
export const googleRoleEmail = (name: string) => card(
  title(`${name}, one last step to go`) +
  para("You signed in to FacultyMatch with Google, but you didn't get to choose how you want to use it: as <strong>faculty</strong>, so institutions can find you, or as an <strong>institution</strong>, to search for faculty talent. It takes ten seconds, and then you can build your profile.") +
  button(`${SITE}/en/login`, "Finish my sign-up", ORANGE) +
  note("Click “Continue with Google” and we'll take you straight to the last step. This is the only time we'll write to you about it: if you're no longer interested, you don't need to do anything."),
);
