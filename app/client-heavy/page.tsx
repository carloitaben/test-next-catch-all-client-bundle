import DynamicIterator from "@/components/DynamicIterator";

export default function Page() {
  return (
    <DynamicIterator
      items={[
        {
          name: "ClientComponentHeavy",
          id: "2",
        },
      ]}
    />
  );
}
