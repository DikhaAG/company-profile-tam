import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: [
    // Only run Clerk middleware on auth and dashboard routes so public pages don't trigger Clerk handshakes
    "/dashboard(.*)",
    "/login(.*)",
  ],
};
