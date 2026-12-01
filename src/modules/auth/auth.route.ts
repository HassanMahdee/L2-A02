import { Router } from "express";
import { validate } from "../../middlewares/validate.middleware.js";
import { login, signup } from "./auth.controller.js";
import { loginBodySchema, signupBodySchema } from "./auth.validation.js";

const authRouter = Router();

authRouter.post("/signup", validate({ body: signupBodySchema }), signup);
authRouter.post("/login", validate({ body: loginBodySchema }), login);

export default authRouter;
