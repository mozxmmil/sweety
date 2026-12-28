import { Router, type Request } from "express";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import type { Pool } from "pg";
import { z } from "zod";

const credentials = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(254),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .refine(
      (p) => Buffer.byteLength(p) <= 72,
      "Use at most 72 bytes for your password.",
    ),
});
const signup = credentials.extend({
  name: z.string().trim().min(1, "Enter your name.").max(80),
});
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function session(req: Request) {
  return digest(
    req.headers.cookie?.match(/(?:^|; *)sweety=([a-f0-9]{64})(?:;|$)/)?.[1] ??
      "",
  );
}

export function auth(db: Pool) {
  const router = Router();
  router.post(["/signup", "/login"], async (req, res) => {
    const registering = req.path === "/signup";
    const { email, password } = credentials.parse(req.body);
    let user;
    if (registering) {
      const { name } = signup.parse(req.body);
      const hash = await bcrypt.hash(password, 12);
      const result = await db.query(
        "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id,name,email",
        [name, email, hash],
      );
      user = result.rows[0];
      if (!user)
        return res
          .status(409)
          .json({
            error: "That email is already registered. Sign in instead.",
          });
    } else {
      const result = await db.query("SELECT * FROM users WHERE email=$1", [
        email,
      ]);
      user = result.rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: "Incorrect email or password." });
      }
    }
    const token = randomBytes(32).toString("hex");
    await db.query(
      "DELETE FROM sessions WHERE digest=$1 OR expires_at <= now()",
      [session(req)],
    );
    await db.query(
      "INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",
      [digest(token), user.id],
    );
    res.cookie("sweety", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 604800000,
    });
    res.status(registering ? 201 : 200).json({ name: user.name, email });
  });
  router.delete("/session", async (req, res) => {
    await db.query("DELETE FROM sessions WHERE digest=$1", [session(req)]);
    res.clearCookie("sweety").sendStatus(204);
  });
  router.use(async (req, res, next) => {
    const result = await db.query(
      "SELECT id,name,email FROM users JOIN sessions ON user_id=id WHERE digest=$1 AND expires_at>now()",
      [session(req)],
    );
    if (!result.rowCount)
      return res.status(401).json({ error: "Sign in to continue." });
    res.locals.user = result.rows[0];
    next();
  });
  router.get("/session", (_req, res) => {
    const { name, email } = res.locals.user;
    res.json({ name, email });
  });
  return router;
}
