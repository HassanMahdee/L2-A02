import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import * as authService from "./auth.service.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";

export const signup: RequestHandler = async (req, res) => {
  // validate(signupBodySchema) already verified and trimmed req.body
  const user = await authService.signup(req.body as SignupInput);
  sendResponse(res, 201, "User registered successfully", user);
};

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body as LoginInput);
  sendResponse(res, 200, "Login successful", result);
};
