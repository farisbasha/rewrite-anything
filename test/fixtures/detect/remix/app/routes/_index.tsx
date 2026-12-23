import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";

export const loader = async () => json({ greeting: "Hello" });

export default function Index() {
  const data = useLoaderData<typeof loader>();
  return <h1>{data.greeting}</h1>;
}
