import { Router } from "express";
import * as auth from "../services/auth.service.js";
import { requireAuth } from "../middleware/auth.js";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearAuthCookies,
  setAuthCookies
} from "../auth.cookies.js";

const router = Router();

export { sessionCookieOptions } from "../auth.cookies.js";

const handle = (fn) => (req, res, next) => fn(req, res).catch(next);

const startSession = (signupOrLogin, statusCode = 200) =>
  handle(async (req, res) => {
    const session = await signupOrLogin(req.body);
    setAuthCookies(res, session);
    const user = await auth.userFromToken(session.access_token);
    res.status(statusCode).json({ user });
  });

router.post("/signup/student", startSession(auth.signupStudent, 201));
router.post("/signup/teacher", startSession(auth.signupTeacher, 201));
router.post("/signup/parent", startSession(auth.signupParent, 201));
router.post("/login", startSession(auth.login));

router.post(
  "/refresh",
  handle(async (req, res) => {
    const session = await auth.refresh(req.cookies?.[REFRESH_COOKIE]);
    setAuthCookies(res, session);
    res.json({ ok: true });
  })
);

router.post(
  "/logout",
  handle(async (req, res) => {
    try {
      await auth.logout(req.cookies?.[ACCESS_COOKIE]);
    } finally {
      // Browser state is cleared even if Supabase is temporarily unavailable.
      clearAuthCookies(res);
    }
    res.json({ ok: true });
  })
);

router.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));

export default router;
