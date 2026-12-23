import { index, layout, prefix, route } from "@react-router/dev/routes";

export default [
  // route("commented", "./routes/commented.tsx"),
  index("./routes/home.tsx"),

  route("about", "./routes/about.tsx"),

  route("projects", "./routes/projects.tsx", [
    index("./routes/projects-home.tsx"),
    route(":id", "./routes/project.tsx"),
  ]),

  route("teams/:teamId", "./routes/team.tsx", { id: "team" }),

  ...prefix("dashboard", [
    layout("./layouts/dashboard.tsx", [
      index("./routes/dashboard-home.tsx"),
      route("settings", "./routes/dashboard-settings.tsx"),
    ]),
  ]),
];
