"use client";
import { lazy, Suspense, ComponentType } from "react";

type Props = {
  items: {
    name: string;
    id: string;
  }[];
};

const cache = new Map<string, ComponentType>();

function getModule(name: string): ComponentType {
  if (!cache.has(name)) {
    cache.set(name, lazy(() => import(`@/modules/${name}`)));
  }
  return cache.get(name) as ComponentType;
}

export default function DynamicIterator({ items }: Props) {
  return items.map((item) => {
    const Module = getModule(item.name);
    return (
      <div key={item.id} className="m-4 p-4 border">
        <div>
          {item.name}@${item.id}
        </div>
        <Suspense fallback={null}>
          <Module />
        </Suspense>
      </div>
    );
  });
}
