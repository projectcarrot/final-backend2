import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "mydefaultjwtsecret";

function readBearerToken(request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return null;
  }
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.slice("Bearer ".length).trim();
}

function readCookieToken(request) {
  return request.cookies.get("token")?.value || null;
}

export function requireAuth(request) {
  const token = readCookieToken(request) || readBearerToken(request);
  if (!token) {
    return {
      ok: false,
      status: 401,
      message: "Unauthorized",
    };
  }

  try {
    const user = jwt.verify(token, JWT_SECRET);
    return {
      ok: true,
      user,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      message: "Unauthorized",
    };
  }
}

export function requireRole(request, roles = []) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return auth;
  }

  if (!roles.includes(auth.user.role)) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden",
    };
  }

  return auth;
}
