export const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

export async function sendEmail({to,subject,html}, {env=process.env,fetchImpl=globalThis.fetch}={}) {
  const key=env.BREVO_API_KEY?.trim(), email=env.BREVO_SENDER_EMAIL?.trim();
  if(!key || !email) throw new Error("Missing Brevo email configuration");
  if(typeof to!=="string" || !to.trim()) throw new Error("Missing recipient");
  let response;
  try {
    response=await fetchImpl("https://api.brevo.com/v3/smtp/email",{
      method:"POST",headers:{"api-key":key,"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({sender:{email,name:env.BREVO_SENDER_NAME?.trim() || "Sita Rama Putharekulu"},to:[{email:to}],subject,htmlContent:html}),
      signal:AbortSignal.timeout(4500)
    });
  } catch { throw new Error("Brevo connection failed or timed out"); }
  if(!response.ok) throw new Error("Brevo rejected email (HTTP "+response.status+")");
  const result=await response.json();
  if(!result.messageId) throw new Error("Brevo response missing message ID");
  return result;
}
