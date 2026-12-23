import { useLoaderData } from "react-router";

export const loader = async () => ({ greeting: "Hello" });

export default function Index() {
  const data = useLoaderData<typeof loader>();
  return <h1>{data.greeting}</h1>;
}
