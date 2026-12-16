import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createMatches, Participant } from "@/lib/shuffler";
import { buildEmailHtml, buildEmailSubject } from "@/lib/email-template";
import { detectTheme } from "@/lib/theme";
import { checkRateLimit, getClientIp, reserveDailyEmails } from "@/lib/rate-limiter";
import { cleanName, isValidName, NAME_RULE_MESSAGE } from "@/lib/name-rules";

export interface DrawRequest {
  participants: Participant[];
}

export interface DrawResponse {
  success: boolean;
  sent: number;
  failedCount: number; // Count only — no email addresses exposed
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254; // RFC 5321

export async function POST(req: NextRequest): Promise<NextResponse<DrawResponse>> {
  // ── Rate limiting ──────────────────────────────────────────────────────────
  if (!(await checkRateLimit(getClientIp(req.headers)))) {
    return NextResponse.json(
      { success: false, sent: 0, failedCount: 0, error: "Too many requests. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const body: DrawRequest = await req.json();
    const submitted = body?.participants;

    // ── Structural validation ──────────────────────────────────────────────
    if (!Array.isArray(submitted) || submitted.length < 3) {
      return NextResponse.json(
        { success: false, sent: 0, failedCount: 0, error: "At least 3 participants required." },
        { status: 400 }
      );
    }
    if (submitted.length > 50) {
      return NextResponse.json(
        { success: false, sent: 0, failedCount: 0, error: "Maximum 50 participants allowed." },
        { status: 400 }
      );
    }

    // ── Per-field validation (no user input echoed back in errors) ─────────
    const participants: Participant[] = [];
    for (const p of submitted) {
      if (typeof p?.name !== "string" || typeof p?.email !== "string") {
        return NextResponse.json(
          { success: false, sent: 0, failedCount: 0, error: "Invalid participant data." },
          { status: 400 }
        );
      }
      // Names are normalised here and only the cleaned value is used from now on
      const name = cleanName(p.name);
      if (!name || !p.email.trim()) {
        return NextResponse.json(
          { success: false, sent: 0, failedCount: 0, error: "All participants must have a name and email." },
          { status: 400 }
        );
      }
      // Names go into an email we send, so they must not carry text or links
      if (!isValidName(name)) {
        return NextResponse.json(
          { success: false, sent: 0, failedCount: 0, error: NAME_RULE_MESSAGE },
          { status: 400 }
        );
      }
      if (p.email.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(p.email)) {
        // Generic message — don't echo the invalid email back
        return NextResponse.json(
          { success: false, sent: 0, failedCount: 0, error: "One or more email addresses are invalid." },
          { status: 400 }
        );
      }
      participants.push({ name, email: p.email });
    }

    const emails = participants.map((p) => p.email.toLowerCase());
    if (new Set(emails).size !== emails.length) {
      return NextResponse.json(
        { success: false, sent: 0, failedCount: 0, error: "Duplicate emails found." },
        { status: 400 }
      );
    }

    // ── Global daily send budget ──────────────────────────────────────────
    if (!(await reserveDailyEmails(participants.length))) {
      return NextResponse.json(
        { success: false, sent: 0, failedCount: 0, error: "Daily sending limit reached. Please try again tomorrow." },
        { status: 429 }
      );
    }

    // ── Create matches — never persisted ──────────────────────────────────
    const matches = createMatches(participants);
    const isWinter = detectTheme() === "winter";
    const fromAddress = process.env.RESEND_FROM_EMAIL || "GhostyRaffle <onboarding@resend.dev>";

    // ── Send emails concurrently ──────────────────────────────────────────
    const results = await Promise.allSettled(
      matches.map(({ giver, receiver }) =>
        resend.emails.send({
          from: fromAddress,
          to: giver.email,
          subject: buildEmailSubject(isWinter),
          html: buildEmailHtml({ giverName: giver.name, receiverName: receiver.name, isWinter }),
        })
      )
    );

    let sent = 0;
    let failedCount = 0;

    results.forEach((result) => {
      if (result.status === "fulfilled" && !result.value.error) {
        sent++;
      } else {
        failedCount++;
        // Log server-side only — never expose to client
        const reason =
          result.status === "rejected"
            ? result.reason?.message
            : result.value.error?.message;
        console.error("[GhostyRaffle] Email delivery failure:", reason);
      }
    });

    return NextResponse.json({ success: failedCount === 0, sent, failedCount });
  } catch (err: unknown) {
    // Log full error server-side, return generic message to client
    console.error("[GhostyRaffle] Unhandled error in /api/draw:", err);
    return NextResponse.json(
      { success: false, sent: 0, failedCount: 0, error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
