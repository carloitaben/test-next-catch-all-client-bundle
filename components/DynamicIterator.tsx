import { lazy, ComponentType } from "react";

type Props = {
  items: {
    name: string;
    id: string;
  }[];
};

const cache = new Map<string, ComponentType>();

// The cache ensures each name maps to a stable component reference. React uses
// referential identity to track lazy components: a new reference on every
// render is treated as a new component type, causing React to unmount and
// remount it, which re-triggers the lazy load and creates an infinite loop.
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
      <div key={item.id} className="m-4 p-4 border">
        <div>
          {item.name}@${item.id}
        </div>
        <Module />
      </div>
    );
  });
}
