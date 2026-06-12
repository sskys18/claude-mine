import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { COLORS, colorize, gray, boldWhite } from '../utils/colors.js';
import { formatMinutes } from '../utils/formatters.js';

const STATE = process.env.CC_PROXY_STATE ?? join(homedir(), 'cc-account-proxy', 'state.json');

interface PAccount { label: string; dead: boolean; cooldownUntil: number; usage?: { used5h: number; used7d: number }; }
interface PState { ts: number; accounts: PAccount[]; sessions: Record<string, { account: string }>; pool: { allCooling: boolean }; }

function dotColor(a: PAccount, now: number): string {
  if (a.dead) return COLORS.boldRed;
  if (a.cooldownUntil > now) return COLORS.boldYellow;
  const u = a.usage;
  if (u && Math.max(u.used5h, u.used7d) >= 0.9) return COLORS.boldYellow;
  return COLORS.boldGreen;
}

/** Compact pool segment to APPEND to the existing claude line (no separate
 *  line). Shows each account as a health dot + label, the active session's
 *  account bolded. Empty string when no proxy state exists. The claude line
 *  already shows the active account's 5h/7d %, so this omits per-account %. */
export function proxyAccountsSegment(): string {
  if (!existsSync(STATE)) return '';
  let s: PState;
  try { s = JSON.parse(readFileSync(STATE, 'utf-8')); } catch { return ''; }
  if (!s.accounts?.length) return '';
  const now = Date.now();
  const surface = process.env.CMUX_SURFACE_ID;
  const mine = surface ? s.sessions?.[surface]?.account : undefined;

  const dots = s.accounts.map((a) => {
    const label = a.label === mine ? boldWhite(a.label) : gray(a.label);
    let seg = `${colorize('●', dotColor(a, now))} ${label}`;
    if (a.cooldownUntil > now) seg += ` ${gray(formatMinutes(a.cooldownUntil - now))}`;
    return seg;
  });
  let out = dots.join(' ');
  if (now - s.ts > 120_000) out += ` ${gray('stale')}`;
  return out;
}
