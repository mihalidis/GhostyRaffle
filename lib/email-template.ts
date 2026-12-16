interface EmailData {
  giverName: string;
  receiverName: string;
  isWinter: boolean;
}

/** Escapes HTML special chars to prevent injection in email bodies. */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/**
 * Strips CR/LF to prevent email header injection via the Subject line.
 * e.g. "Alice\r\nBcc: attacker@evil.com" → "AliceBcc: attacker@evil.com"
 */
function stripHeaderChars(str: string): string {
  return str.replace(/[\r\n\t]/g, " ").trim();
}

export function buildEmailHtml({ giverName, receiverName, isWinter }: EmailData): string {
  // Sanitize all user-supplied values before interpolating into HTML
  giverName = escapeHtml(giverName);
  receiverName = escapeHtml(receiverName);
  const palette = isWinter
    ? { bg: "#0F0F28", surface: "#1A1540", inset: "#0F0F28", border: "#3D2D7E", accent: "#4FC3F7", text: "#F0EAFF", muted: "#C8BFE8" }
    : { bg: "#1A1530", surface: "#241A45", inset: "#1A1530", border: "#4A3080", accent: "#FF007F", text: "#F0EAFF", muted: "#C8BFE8" };

  // Press Start 2P only for short headings; running text uses VT323,
  // a readable pixel face, with a monospace fallback, since many mail clients ignore web fonts.
  const display = "'Press Start 2P','Courier New',monospace";
  const body = "'VT323','Courier New',Courier,monospace";

  const ghost = isWinter ? "❄️👻" : "👻";
  const title = isWinter ? "WINTER GHOST RAFFLE" : "GHOSTY RAFFLE";
  const emoji = isWinter ? "🎁❄️" : "🎁✨";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:${palette.bg};font-family:${body};font-size:20px;line-height:1.5;color:${palette.text};padding:32px 16px}
  .container{max-width:580px;margin:0 auto;background:${palette.surface};border:4px solid ${palette.border};padding:36px}
  .header{text-align:center;margin-bottom:28px;border-bottom:2px dashed ${palette.border};padding-bottom:24px}
  .ghost-art{font-size:52px;display:block;margin-bottom:16px}
  .title{font-family:${display};font-size:18px;color:${palette.accent};line-height:1.8;letter-spacing:2px;text-transform:uppercase}
  .subtitle{font-size:18px;color:${palette.muted};margin-top:8px;letter-spacing:2px;text-transform:uppercase}
  .intro{font-size:21px;line-height:1.5;color:${palette.text};margin-bottom:20px}
  .intro-name{color:${palette.accent};}
  .card{background:${palette.inset};border:3px solid ${palette.accent};padding:28px;margin:24px 0;text-align:center}
  .label{font-size:18px;color:${palette.muted};text-transform:uppercase;letter-spacing:3px;margin-bottom:14px}
  .value{font-size:36px;color:${palette.accent};line-height:1.3;word-break:break-word}
  .message{font-size:20px;line-height:1.5;color:${palette.text};margin-top:24px;padding:20px;border:2px dashed ${palette.border};background:${palette.inset}}
  .footer{text-align:center;margin-top:28px;padding-top:16px;border-top:2px dashed ${palette.border}}
  .footer-text{font-size:18px;color:${palette.muted};line-height:1.5}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <span class="ghost-art">${ghost}</span>
    <div class="title">${title}</div>
    <div class="subtitle">Secret Gift Exchange ${emoji}</div>
  </div>

  <p class="intro">
    Hey <span class="intro-name">${giverName}</span>! 👋<br/><br/>
    You have been matched with someone special for the gift exchange…
  </p>

  <div class="card">
    <div class="label">🎁 Your secret match is</div>
    <div class="value">${receiverName}</div>
  </div>

  <div class="message">
    🔒 This is your secret — only you know!<br/><br/>
    Nobody else can see who you got, not even the person who set up the draw.<br/><br/>
    Keep it secret, keep it fun! 👻
  </div>

  <div class="footer">
    <div class="footer-text">
      Sent by Ghosty Raffle 👻<br/>
      Your privacy is protected — no data was saved.
    </div>
  </div>
</div>
</body>
</html>`;
}

export function buildEmailSubject(giverName: string, isWinter: boolean): string {
  const safe = stripHeaderChars(giverName);
  return isWinter
    ? `❄️👻 ${safe}, your Winter Ghost match awaits...`
    : `👻 ${safe}, the Ghosty spirits have spoken...`;
}
