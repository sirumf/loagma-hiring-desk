import { useState } from "react";

export default function Brand({ subtitle }) {
  const [missing, setMissing] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {!missing && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sand p-1.5">
          <img src="/loagma-logo.png" alt="Loagma logo" className="h-full w-full object-contain" onError={() => setMissing(true)} />
        </span>
      )}
      <div className="leading-tight">
        <p className="text-base font-semibold">LOAGMA</p>
        <p className="text-xs opacity-70">{subtitle}</p>
      </div>
    </div>
  );
}
