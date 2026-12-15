import { NextResponse, type NextRequest } from "next/server";
import {
  WEB_DEVICE_COOKIE_NAME,
  getWebAccessState,
  isBridgeAppRequest,
  isWebDeviceAuthorized,
  isWebGateEnforced,
  verifyUpdateFeedToken,
  verifyWebDeviceToken,
} from "@/lib/server/web-access";

function buildStealth404(request: NextRequest, clearDeviceCookie: boolean): NextResponse {
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  const res = isApi
    ? NextResponse.json({ error: "Not Found" }, { status: 404 })
    : NextResponse.rewrite(new URL("/__not-found-stealth", request.url), {
        status: 404,
      });

  if (clearDeviceCookie) {
    res.cookies.set(WEB_DEVICE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === "/api/admin/device-gate" ||
    pathname === "/admin/icon.svg" ||
    (pathname === "/api/admin/app-update" &&
      verifyUpdateFeedToken(request.nextUrl.searchParams.get("token")))
  ) {
    return NextResponse.next();
  }

  if (!isWebGateEnforced(request)) {
    return NextResponse.next();
  }

  // Four-platform Deep Bridge App clients bypass the web device gate
  if (isBridgeAppRequest(request)) {
    return NextResponse.next();
  }

  const state = await getWebAccessState();
  if (!state.gateEnabled) {
    return NextResponse.next();
  }

  const rawDeviceToken = request.cookies.get(WEB_DEVICE_COOKIE_NAME)?.value;
  if (rawDeviceToken) {
    const payload = verifyWebDeviceToken(rawDeviceToken);
    if (payload && (await isWebDeviceAuthorized(payload.deviceId))) {
      return NextResponse.next();
    }
    return buildStealth404(request, true);
  }

  return buildStealth404(request, false);
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
