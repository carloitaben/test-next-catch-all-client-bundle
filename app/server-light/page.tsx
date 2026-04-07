import DynamicIterator from "@/components/DynamicIterator";

export default function Page() {
  return (
    <DynamicIterator
      items={[
        {
          name: "ServerComponentLight",
          id: "0",
        },
      ]}
    />
  );
}
