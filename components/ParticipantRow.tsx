"use client";

import { Participant } from "@/lib/shuffler";
import { X } from "lucide-react";
import { MAX_NAME_LENGTH } from "@/lib/name-rules";

interface ParticipantRowProps {
  index: number;
  participant: Participant;
  onChange: (index: number, field: keyof Participant, value: string) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
  error?: { name?: string; email?: string };
}

export default function ParticipantRow({
  index,
  participant,
  onChange,
  onRemove,
  canRemove,
  error,
}: ParticipantRowProps) {
  return (
    <div className="group flex items-start gap-2 sm:gap-3 animate-[fadeIn_0.2s_ease-out]">
      {/* Row number */}
      <div className="w-7 h-11 flex items-center justify-center flex-shrink-0">
        <span className="text-xl text-ink-dim">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      {/* Name */}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <input
          type="text"
          placeholder="Name"
          maxLength={MAX_NAME_LENGTH}
          aria-label={`Participant ${index + 1} name`}
          aria-invalid={Boolean(error?.name)}
          value={participant.name}
          onChange={(e) => onChange(index, "name", e.target.value)}
          className={`
            w-full h-11 px-3 text-2xl font-body
            bg-field text-field-ink placeholder:text-field-hint
            border-2 outline-none
            transition-colors duration-150
            ${error?.name ? "border-danger-line" : "border-field-line focus:border-accent"}
          `}
        />
        {error?.name && (
          <p className="text-xl text-danger">{error.name}</p>
        )}
      </div>

      {/* Email */}
      <div className="flex flex-col gap-1 flex-[2] min-w-0">
        <input
          type="email"
          placeholder="email@address.com"
          aria-label={`Participant ${index + 1} email`}
          aria-invalid={Boolean(error?.email)}
          value={participant.email}
          onChange={(e) => onChange(index, "email", e.target.value)}
          className={`
            w-full h-11 px-3 text-2xl font-body
            bg-field text-field-ink placeholder:text-field-hint
            border-2 outline-none
            transition-colors duration-150
            ${error?.email ? "border-danger-line" : "border-field-line focus:border-accent-2"}
          `}
        />
        {error?.email && (
          <p className="text-xl text-danger">{error.email}</p>
        )}
      </div>

      {/* Remove button */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        disabled={!canRemove}
        aria-label="Remove participant"
        className={`
          w-11 h-11 flex-shrink-0 flex items-center justify-center
          border-2 transition-all duration-75
          ${
            canRemove
              ? "border-line text-ink-muted hover:border-danger hover:text-danger cursor-pointer"
              : "border-line-soft text-line-soft cursor-not-allowed"
          }
        `}
      >
        <X size={16} />
      </button>
    </div>
  );
}
