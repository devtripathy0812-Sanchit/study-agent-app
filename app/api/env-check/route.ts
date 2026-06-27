import { NextResponse } from "next/server";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  return NextResponse.json({
    supabaseUrlPresent: Boolean(supabaseUrl),
    supabaseAnonKeyPresent: Boolean(supabaseAnonKey),
    serviceRoleKeyPresent: Boolean(serviceRoleKey),
    usingUrl: supabaseUrl ? "NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL" : null,
    message: "Use this endpoint to confirm your Supabase env variables are available on the server.",
  });
}
