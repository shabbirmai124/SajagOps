import { type NextRequest } from "next/server";
import { proxy } from "@/proxy";

export async function middleware(request: NextRequest) {
  return proxy(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/properties/:path*",
    "/assets/:path*",
    "/contractors/:path*",
    "/obligations/:path*",
    "/evidence/:path*",
    "/actions/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/login",
    "/register",
    "/reset-password",
  ],
};
