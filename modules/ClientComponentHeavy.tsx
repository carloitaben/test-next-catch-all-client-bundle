"use client";

import json from "@/assets/heavy.json";

export default function ClientComponentHeavy() {
  console.debug(json);
  return (
    <details>
      <summary>ClientComponentHeavy</summary>
      <pre>{JSON.stringify(json, null, 2)}</pre>
    </details>
  );
}
