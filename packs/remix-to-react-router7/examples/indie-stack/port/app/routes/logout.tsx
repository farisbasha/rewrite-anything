import { redirect } from "react-router";

import { logout } from "~/session.server";

import type { Route } from "./+types/logout";

export const action = async ({ request }: Route.ActionArgs) =>
  logout(request);

export const loader = async () => redirect("/");
