import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next({ request });
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values: { name: string; value: string; options: CookieOptions }[]){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
  const {data:{user}}=await supabase.auth.getUser();
  const protectedPrefixes = ["/dashboard", "/properties", "/assets", "/contractors", "/obligations", "/evidence", "/actions", "/reports", "/settings"];
  const isProtected = protectedPrefixes.some((p) => request.nextUrl.pathname === p || request.nextUrl.pathname.startsWith(`${p}/`));
  if (!user && isProtected) { const target=request.nextUrl.clone();target.pathname="/login";return NextResponse.redirect(target); }
  if (user && ["/login","/register"].includes(request.nextUrl.pathname)) { const target=request.nextUrl.clone();target.pathname="/dashboard";return NextResponse.redirect(target); }
  return response;
}
export const config={matcher:["/dashboard/:path*","/properties/:path*","/assets/:path*","/contractors/:path*","/obligations/:path*","/evidence/:path*","/actions/:path*","/reports/:path*","/settings/:path*","/login","/register"]};
