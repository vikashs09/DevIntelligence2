export function isEmailConfigured() {
  return Boolean(process.env.GAS_EMAIL_URL && process.env.GAS_EMAIL_SECRET);
}

export async function sendEmail({ to, subject, text, html }) {
  const url = process.env.GAS_EMAIL_URL;
  const secret = process.env.GAS_EMAIL_SECRET;
  if (!url || !secret) {
    throw new Error("Email delivery is not configured. Add GAS_EMAIL_URL and GAS_EMAIL_SECRET to backend/.env");
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret,
      to,
      subject,
      text,
      html,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data?.error || data?.message || `Email request failed (${res.status})`);
  }
  return data;
}

export async function sendInviteEmail(to, { teamName, teamId, role, token }) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const inviteLine = token ? `\nInvitation link: ${clientUrl}/?invite=${token}` : "";
  const inviteHtml = token ? `<p><a href="${clientUrl}/?invite=${token}">Accept invitation</a></p>` : "";
  await sendEmail({
    to,
    subject: `Invitation to ${teamName} on Dev Intelligence`,
    text: `You have been invited to ${teamName}. Team ID: ${teamId}. Role: ${role}. Sign up at ${clientUrl} and choose Join team using this Team ID.${inviteLine}`,
    html: `<div style="font-family:Arial;padding:24px"><h2>Dev Intelligence</h2><p>You have been invited to <b>${teamName}</b>.</p><p>Team ID: <b>${teamId}</b></p><p>Role: <b>${role}</b></p>${inviteHtml}<p>Open the app and choose <b>Join team</b> during sign up.</p></div>`,
  });
}

export async function sendOtpEmail(to, otp) {
  await sendEmail({
    to,
    subject: "Your Dev Intelligence verification code",
    text: `Your verification code is ${otp}. It expires in 10 minutes.`,
    html: `<div style="font-family:Arial;padding:24px"><h2>Dev Intelligence</h2><p>Your verification code:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px">${otp}</div><p>This code expires in 10 minutes.</p></div>`,
  });
}
