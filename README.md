# Dynamic Module Loading with Code Splitting

A pattern for rendering one of N possible React components based on a runtime string key, without bundling unused modules into pages that don't need them.

---

## Problem

Catch-all routes need to render different components depending on a runtime value — a URL slug, a CMS field, a configuration key. The naïve implementation pulls every possible module into every page's bundle.

### The naïve approach

A barrel file re-exports all modules:

```ts
// lib/modules.ts
import { lazy } from "react";

export const ComponentA = lazy(() => import("@/modules/ComponentA"));
export const ComponentB = lazy(() => import("@/modules/ComponentB"));
export const ComponentHeavy = lazy(() => import("@/modules/ComponentHeavy")); // imports 4MB JSON
```

An iterator component uses it:

```tsx
// components/Iterator.tsx
import * as modules from "@/lib/modules";

export default function Iterator({ items }) {
  return items.map((item) => {
    const Module = modules[item.name];
    return <Module key={item.id} />;
  });
}
```

A page that only ever renders `ComponentA`:

```tsx
// app/component-a/page.tsx
import Iterator from "@/components/Iterator";

export default function Page() {
  return <Iterator items={[{ name: "ComponentA", id: "0" }]} />;
}
```

**Result**: The browser downloads a 600KB+ chunk containing `ComponentHeavy` and its 4MB JSON dependency on every page that uses `Iterator`, even when `ComponentHeavy` never renders.

### Root cause

`import * as modules from "@/lib/modules"` is a **static import**. The bundler (Webpack or Turbopack) sees it as a hard dependency and includes everything `lib/modules.ts` imports — transitively — in the same synchronous chunk as `Iterator`. Tree-shaking cannot help: the bundler can't know at build time which keys the runtime will access.

The `lazy()` wrappers in the barrel file don't help either. The lazy wrapper itself (a tiny object) is in the chunk, but more importantly, the bundler marks the dynamic `import()` calls as potential dependencies of that chunk, pulling their contents in.

---

## Solution

Replace the static barrel import with a **template literal dynamic import** and memoize the result at module scope.

### How bundlers handle template literal imports

When a bundler encounters:

```ts
import(`@/modules/${name}`);
```

It cannot know the value of `name` at build time, so it scans the target directory and creates a **context module** — a small runtime map of every possible filename to a chunk loader:

```js
// compiled output (simplified)
{
  "@/modules/ComponentA":   { id: 1, load: () => import("chunk-a.js") },
  "@/modules/ComponentB":   { id: 2, load: () => import("chunk-b.js") },
  "@/modules/ComponentHeavy": { id: 3, load: () => import("chunk-heavy.js") },
}
```

Each module gets its **own separate async chunk**. At runtime, only the chunk corresponding to the actual value of `name` is fetched. If `name` is `"ComponentA"`, only `chunk-a.js` is downloaded. `chunk-heavy.js` is never requested.

The context module itself is tiny and travels with the iterator component's chunk.

---

## Implementation

### Directory structure

All dynamically-loaded modules live in a flat directory. The directory name is the contract — the string key passed at runtime must exactly match the filename (without extension).

```
modules/
  ComponentA.tsx        ← loaded when name === "ComponentA"
  ComponentB.tsx        ← loaded when name === "ComponentB"
  ComponentHeavy.tsx    ← loaded when name === "ComponentHeavy"
```

Each module exports a single default React component:

```tsx
// modules/ComponentHeavy.tsx
"use client";
import data from "@/assets/heavy.json";

export default function ComponentHeavy() {
  return <pre>{JSON.stringify(data)}</pre>;
}
```

### The iterator component

```tsx
// components/DynamicIterator.tsx
"use client";
import { lazy, ComponentType } from "react";

type Props = {
  items: {
    name: string; // must match a filename in modules/
    id: string;
  }[];
};

const cache = new Map<string, ComponentType>();

function getModule(name: string): ComponentType {
  if (!cache.has(name)) {
    cache.set(
      name,
      lazy(() => import(`@/modules/${name}`)),
    );
  }
  return cache.get(name) as ComponentType;
}

export default function DynamicIterator({ items }: Props) {
  return items.map((item) => {
    const Module = getModule(item.name);
    return (
      <div key={item.id}>
        <Module />
      </div>
    );
  });
}
```

**Why not explicit `lazy()` at module scope**: An explicit map like:

```ts
const moduleMap = {
  ComponentA: lazy(() => import("@/modules/ComponentA")),
  ComponentHeavy: lazy(() => import("@/modules/ComponentHeavy")),
};
```

also produces separate chunks, but all chunk references are statically visible in the file. Next.js may emit `<link rel="prefetch">` for all of them on any page that imports this file, causing the browser to eagerly prefetch chunks for components that will never render. The template literal approach avoids this — Next.js cannot predict which specific chunks the context module will request at runtime.

### SSR behavior (no `<Suspense>`)

Without a `<Suspense>` boundary wrapping `<Module />`, Next.js resolves the lazy import **server-side** during SSR. The component's rendered output is embedded in the initial HTML. The browser never needs to fetch the async chunk for that component, because the content is already in the HTML.

Consequence: on pages where `ComponentHeavy` renders, the HTML will be large (it includes the rendered output). The JS chunk for `ComponentHeavy` is never downloaded. This is the intended tradeoff — content is delivered immediately via SSR, at the cost of a heavier HTML payload.

If you wrap with `<Suspense>`, the module is fetched lazily on the client after initial render. The chunk is downloaded when the component mounts.

### Usage in pages

**Static page** (single known component):

```tsx
// app/component-a/page.tsx
import DynamicIterator from "@/components/DynamicIterator";

export default function Page() {
  return <DynamicIterator items={[{ name: "ComponentA", id: "0" }]} />;
}
```

**Catch-all route** with `generateStaticParams`:

```tsx
// app/dynamic/[slug]/page.tsx
import DynamicIterator from "@/components/DynamicIterator";

export async function generateStaticParams() {
  return [{ slug: "component-a" }, { slug: "component-heavy" }];
}

const paramModuleMap = {
  "component-a": "ComponentA",
  "component-heavy": "ComponentHeavy",
};

export default async function Page(props: PageProps<"/dynamic/[slug]">) {
  const params = await props.params;
  return (
    <DynamicIterator
      items={[
        {
          name: paramModuleMap[params.slug as keyof typeof paramModuleMap],
          id: params.slug,
        },
      ]}
    />
  );
}
```

The page is a server component. It resolves the slug to a module name and passes it to `DynamicIterator`. `DynamicIterator` handles the actual dynamic import on both server (SSR) and client (hydration).

---

## Alternatives considered

| Approach                              | Bundle split? | Prefetch risk | Notes                                      |
| ------------------------------------- | ------------- | ------------- | ------------------------------------------ |
| `import *` from barrel                | No            | —             | Root cause of the problem                  |
| Explicit `lazy()` map at module scope | Yes           | High          | Next.js may prefetch all chunks            |
| Template literal + module-scope `Map` | Yes           | None          | Adopted solution                           |
| `lazy()` called inside render         | Yes           | None          | Infinite loading loop — broken             |
| `React.cache`                         | Yes           | None          | RSC only, unavailable in client components |

---

## Verification

After building (`next build`) and starting the production server (`next start`):

```js
// Run in browser console on any page
performance
  .getEntriesByType("resource")
  .filter((e) => e.initiatorType === "script")
  .map((e) => ({
    name: e.name.split("/").pop(),
    transferSize: e.transferSize,
  }));
```

On a page that renders only light components, `chunk-heavy.js` must not appear in the output.

For HTML size comparison:

```sh
curl -so /dev/null -w "%{size_download}" http://localhost:3000/component-a
curl -so /dev/null -w "%{size_download}" http://localhost:3000/component-heavy
```

The heavy page will have a significantly larger HTML response (the rendered output is SSR-ed into it). Neither page should trigger a download of the heavy JS chunk.
