"use client";

import { useState } from "react";
import { CopyIcon } from "./icons";

export default function CopyButton({ text, icon = true }: { text: string; icon?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };
  return (
    <button className="copy" type="button" onClick={copy}>
      {icon && <CopyIcon />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
