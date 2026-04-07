import json from "@/assets/heavy.json";

export default function ServerComponentHeavy() {
  console.debug(json);
  return (
    <details>
      <summary>ServerComponentHeavy</summary>
      <pre>{JSON.stringify(json, null, 2)}</pre>
    </details>
  );
}
