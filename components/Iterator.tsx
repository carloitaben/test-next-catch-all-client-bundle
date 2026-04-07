import * as modules from "@/lib/modules";

type Props = {
  items: {
    name: string;
    id: string;
  }[];
};

export default function Iterator({ items }: Props) {
  return items.map((item) => {
    const Module = modules[item.name as keyof typeof modules];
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
