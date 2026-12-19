import type { CertificateRecord } from '../types/roadmap';

export type CertificateTheme = 'dark' | 'light';

const CERT_WIDTH = 1600;
const CERT_HEIGHT = 1120;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCornerMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 38);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * 38, y);
  ctx.stroke();
}

export function renderCertificateCanvas(
  canvas: HTMLCanvasElement,
  cert: CertificateRecord,
  theme: CertificateTheme = 'dark',
): void {
  canvas.width = CERT_WIDTH;
  canvas.height = CERT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = theme === 'dark';

  // Background surface
  if (isDark) {
    const bg = ctx.createLinearGradient(0, 0, CERT_WIDTH, CERT_HEIGHT);
    bg.addColorStop(0, '#070B14');
    bg.addColorStop(0.5, '#0D1526');
    bg.addColorStop(1, '#091020');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

    // Subtle radial architectural glow
    const glow = ctx.createRadialGradient(CERT_WIDTH / 2, 240, 20, CERT_WIDTH / 2, 240, 680);
    glow.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
    glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);
  } else {
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

    const wash = ctx.createLinearGradient(0, 0, CERT_WIDTH, CERT_HEIGHT);
    wash.addColorStop(0, 'rgba(14, 165, 233, 0.05)');
    wash.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    wash.addColorStop(1, 'rgba(15, 23, 42, 0.04)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);
  }

  const primaryText = isDark ? '#F8FAFC' : '#0F172A';
  const secondaryText = isDark ? '#94A3B8' : '#475569';
  const accent = isDark ? '#38BDF8' : '#0284C7';
  const borderOuter = isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.35)';
  const borderInner = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.16)';
  const surfacePill = isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF';

  // Subtle architectural grid lines in header band
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.04)' : 'rgba(15, 23, 42, 0.03)';
  ctx.lineWidth = 1;
  for (let gx = 96; gx < CERT_WIDTH; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 64);
    ctx.lineTo(gx, CERT_HEIGHT - 64);
    ctx.stroke();
  }

  // Outer & inner frames
  ctx.strokeStyle = borderOuter;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 48, 48, CERT_WIDTH - 96, CERT_HEIGHT - 96, 18);
  ctx.stroke();

  ctx.strokeStyle = borderInner;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 68, 68, CERT_WIDTH - 136, CERT_HEIGHT - 136, 12);
  ctx.stroke();

  // Registration corners
  drawCornerMark(ctx, 92, 92, 1, 1, accent);
  drawCornerMark(ctx, CERT_WIDTH - 92, 92, -1, 1, accent);
  drawCornerMark(ctx, 92, CERT_HEIGHT - 92, 1, -1, accent);
  drawCornerMark(ctx, CERT_WIDTH - 92, CERT_HEIGHT - 92, -1, -1, accent);

  // Brand emblem & wordmark
  ctx.fillStyle = isDark ? '#0284C7' : '#0369A1';
  drawRoundedRect(ctx, CERT_WIDTH / 2 - 148, 134, 42, 42, 10);
  ctx.fill();

  // Simple geometric merge icon inside badge
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(CERT_WIDTH / 2 - 133, 146);
  ctx.lineTo(CERT_WIDTH / 2 - 133, 165);
  ctx.moveTo(CERT_WIDTH / 2 - 121, 165);
  ctx.quadraticCurveTo(CERT_WIDTH / 2 - 121, 152, CERT_WIDTH / 2 - 133, 152);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primaryText;
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SkillBridge AI', CERT_WIDTH / 2 - 92, 156);

  // Certificate Eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('CERTIFICATE OF ROADMAP COMPLETION', CERT_WIDTH / 2, 246);

  // Presentation line
  ctx.fillStyle = secondaryText;
  ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText('This certifies that', CERT_WIDTH / 2, 326);

  // Learner Name
  const name = (cert.learnerName || 'SkillBridge Learner').trim();
  const nameFontSize = name.length > 26 ? 56 : name.length > 18 ? 66 : 78;
  ctx.fillStyle = primaryText;
  ctx.font = `800 ${nameFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(name, CERT_WIDTH / 2, 412);

  // Underline accent under learner name
  const underlineW = Math.min(820, Math.max(360, ctx.measureText(name).width + 80));
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CERT_WIDTH / 2 - underlineW / 2, 466);
  ctx.lineTo(CERT_WIDTH / 2 + underlineW / 2, 466);
  ctx.stroke();

  // Body statement
  ctx.fillStyle = secondaryText;
  ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    'has completed all interactive stages, hands-on practice problems,',
    CERT_WIDTH / 2,
    528,
  );
  ctx.fillText('and knowledge assessments for the career track', CERT_WIDTH / 2, 566);

  // Career track title box
  const trackText = cert.careerTitle;
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  const trackBoxW = Math.min(1120, Math.max(520, ctx.measureText(trackText).width + 120));
  ctx.fillStyle = surfacePill;
  drawRoundedRect(ctx, CERT_WIDTH / 2 - trackBoxW / 2, 616, trackBoxW, 92, 14);
  ctx.fill();
  ctx.strokeStyle = borderOuter;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = primaryText;
  ctx.fillText(trackText, CERT_WIDTH / 2, 664);

  // Key verification metrics row
  const stats = [
    { label: 'STAGES MASTERED', value: `${cert.completedStages} / ${cert.totalStages}` },
    { label: 'QUIZ AVERAGE', value: `${Math.round(cert.averageQuizScore)}%` },
    { label: 'ISSUED DATE', value: cert.issuedAt },
  ];

  const colSpan = 320;
  stats.forEach((stat, idx) => {
    const cx = CERT_WIDTH / 2 + (idx - 1) * colSpan;
    ctx.fillStyle = secondaryText;
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(stat.label, cx, 782);

    ctx.fillStyle = primaryText;
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(stat.value, cx, 822);
  });

  // Divider above footer
  ctx.strokeStyle = borderInner;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(180, 896);
  ctx.lineTo(CERT_WIDTH - 180, 896);
  ctx.stroke();

  // Footer left: credential ID
  ctx.textAlign = 'left';
  ctx.fillStyle = secondaryText;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('CREDENTIAL ID', 180, 944);
  ctx.fillStyle = accent;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(cert.certificateCode, 180, 978);

  // Footer right: issuing authority
  ctx.textAlign = 'right';
  ctx.fillStyle = secondaryText;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('ISSUED BY', CERT_WIDTH - 180, 944);
  ctx.fillStyle = primaryText;
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SkillBridge AI Learning Studio', CERT_WIDTH - 180, 978);

  // Subtle self-paced disclaimer
  ctx.textAlign = 'center';
  ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.65)' : 'rgba(71, 85, 105, 0.75)';
  ctx.font = '400 14px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    'Self-paced mastery credential generated from completed interactive roadmap exercises and quizzes.',
    CERT_WIDTH / 2,
    1022,
  );
}

export function getCertificateDataUrl(
  cert: CertificateRecord,
  theme: CertificateTheme = 'dark',
): string {
  const canvas = document.createElement('canvas');
  renderCertificateCanvas(canvas, cert, theme);
  return canvas.toDataURL('image/png');
}

export function downloadCertificatePng(
  cert: CertificateRecord,
  theme: CertificateTheme = 'dark',
): void {
  const dataUrl = getCertificateDataUrl(cert, theme);
  const link = document.createElement('a');
  const safeTrack = cert.careerTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `skillbridge-certificate-${safeTrack}-${cert.certificateCode}.png`;
  link.href = dataUrl;
  link.click();
}
