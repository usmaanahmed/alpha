import express from "express";
import { login, logout, getMyProfile, changeMyPassword } from "./auth.controller.js";
import { loginSchema, changeMyPasswordSchema } from "./auth.validator.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { requireLogin } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", validateBody(loginSchema), login);

router.post("/logout", logout);

router.get("/me", requireLogin, getMyProfile);

router.patch("/change-password", requireLogin, validateBody(changeMyPasswordSchema), changeMyPassword);

export default router;
