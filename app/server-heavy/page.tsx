import DynamicIterator from "@/components/DynamicIterator";

export default function Page() {
  return (
    <DynamicIterator
      items={[
        {
          name: "ServerComponentHeavy",
          id: "0",
        },
      ]}
    />
  );
}
