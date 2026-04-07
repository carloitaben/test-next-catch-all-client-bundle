import DynamicIterator from "@/components/DynamicIterator";

export async function generateStaticParams() {
  return [
    {
      slug: "server-light",
    },
    {
      slug: "server-heavy",
    },
    {
      slug: "client-light",
    },
    {
      slug: "client-heavy",
    },
  ];
}

const paramModuleMap = {
  "server-light": "ServerComponentLight",
  "server-heavy": "ServerComponentHeavy",
  "client-light": "ClientComponentLight",
  "client-heavy": "ClientComponentLight",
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
