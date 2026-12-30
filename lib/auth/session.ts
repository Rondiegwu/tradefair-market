import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { getIronSession } from "iron-session";
import type { SessionData } from "@/lib/types";

function getSessionPassword(): string {
  const password = process.env.SESSION_PASSWORD;
  if (!password || password.length < 32) {
    throw new Error("SESSION_PASSWORD must be at least 32 characters.");
  }
  return password;
}

export async function getSession() {
  await connection();
  return getIronSession<SessionData>(await cookies(), {
    cookieName: "tradefair_session",
    password: getSessionPassword(),
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
  });
}

export async function getSessionVendorId(): Promise<string | undefined> {
  const session = await getSession();
  if (session.adminId) {
    return undefined;
  }
  return session.vendorId ?? session.sellerId;
}

export async function getSessionSellerId(): Promise<string | undefined> {
  return getSessionVendorId();
}

export async function getSessionAdminId(): Promise<string | undefined> {
  const session = await getSession();
  if (session.vendorId || session.sellerId) {
    return undefined;
  }
  return session.adminId;
}
