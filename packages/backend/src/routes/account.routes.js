import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  changeEmail,
  changePassword,
  changeUsername,
  getAccount
} from "../services/account.service.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    res.json({ account: await getAccount(req.user) });
  } catch (err) {
    next(err);
  }
});

router.patch("/password", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    res.json(
      await changePassword(req.user, body.current_password, body.new_password)
    );
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/email",
  requireRole("TEACHER", "PARENT"),
  async (req, res, next) => {
    try {
      const body = req.body ?? {};
      res.json(await changeEmail(req.user, body.current_password, body.email));
    } catch (err) {
      next(err);
    }
  }
);

router.patch("/username", requireRole("STUDENT"), async (req, res, next) => {
  try {
    const body = req.body ?? {};
    res.json(
      await changeUsername(req.user, body.current_password, body.username)
    );
  } catch (err) {
    next(err);
  }
});

export default router;
