import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  getCharacter,
  updateCharacter
} from "../services/characters.service.js";

const router = Router();
router.use(requireAuth, requireRole("STUDENT"));

// The signed-in student's character: level, XP, avatar and title.
router.get("/me", async (req, res, next) => {
  try {
    res.json({ character: await getCharacter(req.user.id) });
  } catch (err) {
    next(err);
  }
});

// Pick an unlocked avatar and/or title. Body: { avatar?, title? } (ids).
router.patch("/me", async (req, res, next) => {
  try {
    const changes = {};
    for (const key of ["avatar", "title"]) {
      if (typeof req.body?.[key] === "string") changes[key] = req.body[key];
    }
    res.json({ character: await updateCharacter(req.user.id, changes) });
  } catch (err) {
    next(err);
  }
});

export default router;
