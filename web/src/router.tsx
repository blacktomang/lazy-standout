import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { AuthForms } from "./components/AuthForms.tsx";
import { App } from "./App.tsx";
import { InterviewPractice } from "./components/InterviewPractice.tsx";
import { LandingPage } from "./components/LandingPage.tsx";

async function requireAuth() {
  try {
    const response = await fetch("/api/auth/me", {
      credentials: "include",
    });
    if (response.ok) {
      return;
    }
  } catch {
    // fall through to login
  }
  throw redirect({ to: "/login" });
}

const rootRoute = createRootRoute();

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: () => <AuthForms mode="login" />,
});

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup",
  component: () => <AuthForms mode="signup" />,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app",
  beforeLoad: requireAuth,
  component: App,
});

const practiceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/practice/$id",
  beforeLoad: requireAuth,
  component: InterviewPractice,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LandingPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  signupRoute,
  appRoute,
  practiceRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
