"use client";

import { useState, useCallback } from "react";
import { Plus, Send, RefreshCw, CheckCircle, AlertTriangle } from "lucide-react";
import { Participant } from "@/lib/shuffler";
import { cleanName, isValidName } from "@/lib/name-rules";
import ParticipantRow from "./ParticipantRow";
import PixelButton from "./PixelButton";
import GhostMascot from "./GhostMascot";

const MIN = 3;
const MAX = 50;

const emptyParticipant = (): Participant => ({ name: "", email: "" });

type FieldErrors = Record<number, { name?: string; email?: string }>;
type Status = "idle" | "loading" | "success" | "error";

export default function DrawForm({ ghostColor }: { ghostColor: string }) {
  const [participants, setParticipants] = useState<Participant[]>([
    emptyParticipant(),
    emptyParticipant(),
    emptyParticipant(),
  ]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<{ sent: number; failedCount: number } | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleChange = useCallback(
    (index: number, field: keyof Participant, value: string) => {
      setParticipants((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], [field]: value };
        return next;
      });
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (next[index]) {
          delete next[index][field];
          if (!Object.keys(next[index]).length) delete next[index];
        }
        return next;
      });
      setGlobalError(null);
    },
    []
  );

  const handleAdd = () => {
    if (participants.length < MAX) {
      setParticipants((prev) => [...prev, emptyParticipant()]);
    }
  };

  const handleRemove = (index: number) => {
    if (participants.length <= MIN) return;
    setParticipants((prev) => prev.filter((_, i) => i !== index));
    setFieldErrors((prev) => {
      const next: FieldErrors = {};
      Object.entries(prev).forEach(([k, v]) => {
        const ki = Number(k);
        if (ki < index) next[ki] = v;
        else if (ki > index) next[ki - 1] = v;
      });
      return next;
    });
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const seenEmails = new Set<string>();

    participants.forEach((p, i) => {
      const rowErrors: { name?: string; email?: string } = {};
      const name = cleanName(p.name);
      if (!name) rowErrors.name = "Required";
      else if (!isValidName(name)) rowErrors.name = "Letters and numbers only";
      if (!p.email.trim()) {
        rowErrors.email = "Required";
      } else if (!emailRegex.test(p.email)) {
        rowErrors.email = "Invalid";
      } else if (seenEmails.has(p.email.toLowerCase())) {
        rowErrors.email = "Duplicate";
      } else {
        seenEmails.add(p.email.toLowerCase());
      }
      if (Object.keys(rowErrors).length) errors[i] = rowErrors;
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus("loading");
    setGlobalError(null);
    setResult(null);

    try {
      const res = await fetch("/api/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participants }),
      });
      const data = await res.json();

      if (!res.ok) {
        setGlobalError(data.error || "Something went wrong.");
        setStatus("error");
        return;
      }

      setResult({ sent: data.sent, failedCount: data.failedCount });
      setStatus(data.success ? "success" : "error");
    } catch {
      setGlobalError("Network error. Please try again.");
      setStatus("error");
    }
  };

  const handleReset = () => {
    setParticipants([emptyParticipant(), emptyParticipant(), emptyParticipant()]);
    setFieldErrors({});
    setStatus("idle");
    setResult(null);
    setGlobalError(null);
  };

  const isLoading = status === "loading";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 min-h-0">
      {/* Participant rows — on desktop this is the part that scrolls when the
          list is longer than the viewport; everything else keeps its size.
          The padding/negative margin leaves room for focus outlines. */}
      <div className="flex flex-col gap-2 min-h-0 lg:min-h-[9.5rem] lg:overflow-y-auto p-1 -m-1 lg:pr-2">
        {/* Header labels */}
        <div className="flex gap-2 sm:gap-3 ml-9 sm:ml-10 mr-[52px] sm:mr-14" aria-hidden>
          <span className="flex-1 text-xl text-ink-dim uppercase tracking-widest">
            Name
          </span>
          <span className="flex-[2] text-xl text-ink-dim uppercase tracking-widest">
            Email
          </span>
        </div>

        {participants.map((p, i) => (
          <ParticipantRow
            key={i}
            index={i}
            participant={p}
            onChange={handleChange}
            onRemove={handleRemove}
            canRemove={participants.length > MIN}
            error={fieldErrors[i]}
          />
        ))}
      </div>

      {/* Add participant */}
      {participants.length < MAX && (
        <PixelButton
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleAdd}
          className="w-full flex items-center justify-center gap-2"
        >
          <Plus size={14} />
          ADD PLAYER
        </PixelButton>
      )}

      <div className="text-xl text-ink-muted tracking-wide">
        {participants.length} / {MAX} PLAYERS
      </div>

      {/* Separator */}
      <div className="border-t-2 border-dashed border-line-soft" />

      {/* Global error */}
      {globalError && (
        <div role="alert" className="flex items-start gap-3 p-4 border-2 border-danger-line bg-danger-panel">
          <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-0.5" />
          <p className="text-2xl text-ink">
            {globalError}
          </p>
        </div>
      )}

      {/* Success state */}
      {status === "success" && result && (
        <div role="status" className="flex flex-col items-center gap-4 p-6 border-2 border-success bg-success-panel">
          <GhostMascot size={56} color={ghostColor} variant="success" />
          <div className="text-center">
            <p className="font-display text-sm text-success mb-3">
              DRAW COMPLETE!
            </p>
            <p className="text-3xl text-ink">
              {result.sent} GHOST MAIL{result.sent !== 1 ? "S" : ""} SENT
            </p>
            {result.failedCount > 0 && (
              <p className="text-2xl text-danger mt-1">
                {result.failedCount} FAILED
              </p>
            )}
          </div>
          <p className="text-2xl text-ink-muted text-center">
            NO MATCHES WERE STORED.
            <br />
            THE GHOSTS KNOW. NO ONE ELSE DOES.
          </p>
        </div>
      )}

      {/* Partial error */}
      {status === "error" && result && (
        <div role="alert" className="p-4 border-2 border-danger-line bg-danger-panel">
          <p className="text-2xl text-ink">
            {result.failedCount} GHOST MAIL{result.failedCount !== 1 ? "S" : ""} COULD NOT BE DELIVERED.
            <br />CHECK SERVER LOGS FOR DETAILS.
          </p>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col items-center gap-4 py-4">
          <GhostMascot size={48} color={ghostColor} variant="shuffle" />
          <p className="font-display text-[11px] text-ink-muted animate-pulse">
            SHUFFLING GHOSTS...
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col gap-3">
        {status !== "success" ? (
          <PixelButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            {isLoading ? "HAUNTING..." : "START DRAW"}
          </PixelButton>
        ) : (
          <PixelButton
            type="button"
            variant="secondary"
            size="lg"
            onClick={handleReset}
            className="w-full flex items-center justify-center gap-3"
          >
            <RefreshCw size={16} />
            NEW DRAW
          </PixelButton>
        )}
      </div>
    </form>
  );
}
