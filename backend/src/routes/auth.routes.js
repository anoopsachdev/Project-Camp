import { Router } from "express";
import {
  changePassword,
  forgotPasswordRequest,
  getCurrentUser,
  login,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resendEmailVerification,
  resetForgotPassword,
  verifyEmail,
} from "../controllers/auth.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  userResetForgotPasswordValidator,
  userLoginValidator,
  userRegisterValidator,
  userForgotPasswordValidator,
  userChangeCurrentPasswordValidator,
} from "../validators/index.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authLimiter, sensitiveLimiter } from "../middlewares/rate-limit.js";

const router = Router();
// unsecured routes
router
  .route("/register")
  .post(sensitiveLimiter, userRegisterValidator(), validate, registerUser);
router.route("/login").post(authLimiter, userLoginValidator(), validate, login);
router
  .route("/verify-email/:verificationToken")
  .get(sensitiveLimiter, verifyEmail);
router.route("/refresh-token").post(authLimiter, refreshAccessToken);
router
  .route("/forgot-password")
  .post(
    sensitiveLimiter,
    userForgotPasswordValidator(),
    validate,
    forgotPasswordRequest,
  );
router
  .route("/reset-password/:resetToken")
  .post(
    sensitiveLimiter,
    userResetForgotPasswordValidator(),
    validate,
    resetForgotPassword,
  );

// secured routes
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router
  .route("/change-password")
  .post(
    verifyJWT,
    sensitiveLimiter,
    userChangeCurrentPasswordValidator(),
    validate,
    changePassword,
  );
router
  .route("/resend-email-verification")
  .post(verifyJWT, sensitiveLimiter, resendEmailVerification);
export default router;
