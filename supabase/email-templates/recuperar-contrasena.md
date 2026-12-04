# Correo de "recuperar contraseña" en dos idiomas

Este correo no sale desde nuestro código: lo envía Supabase con una plantilla
de su panel. Para que las cuentas en inglés lo reciban en inglés hay que
envolver la plantilla actual. El texto en español no se toca.

Dónde: panel de Supabase → **Authentication** → **Emails** → **Reset password**.

Antes de empezar, copia el asunto y el contenido actuales en un documento
aparte, por si hay que volver atrás.

## 1. Asunto

Sustituye `ASUNTO ACTUAL` por el asunto que tengas ahora:

```
{{ if eq (print .Data.locale) "en" }}Reset your FacultyMatch password{{ else }}ASUNTO ACTUAL{{ end }}
```

## 2. Contenido: pega esto AL PRINCIPIO, antes de todo lo que haya

```html
{{ if eq (print .Data.locale) "en" }}
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#f8fafc;padding:32px 16px;">
  <div style="background:#0D2240;border-radius:12px 12px 0 0;padding:24px;text-align:center;">
    <img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;"><span style="color:#fff;font-size:20px;font-weight:900;vertical-align:middle;">facultymatch</span>
  </div>
  <div style="background:#fff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;padding:32px;">
    <h1 style="margin:0 0 12px;color:#0D2240;font-size:22px;">Reset your password</h1>
    <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 24px;">We received a request to reset the password for your FacultyMatch account. Click the button to choose a new one.</p>
    <p style="text-align:center;margin:0 0 24px;"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1B4FD8;color:#fff;padding:14px 30px;border-radius:10px;font-weight:700;text-decoration:none;">Reset password &rarr;</a></p>
    <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin:0;">If you didn't request this, you can safely ignore this email.</p>
  </div>
</div>
{{ else }}
```

## 3. Contenido: pega esto AL FINAL, después de todo lo que haya

```
{{ end }}
```

## 4. Probar

Guarda, entra en `facultymatch.app/en/reset-password` con una cuenta creada
desde la web en inglés y comprueba que llega en inglés. Repite desde
`facultymatch.app/reset-password` con una cuenta en español: debe llegar como
siempre.
