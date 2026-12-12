import { Router } from "express";
import {
    forgotPasswordHandler,
    loginHandler,
    logoutUser,
    meHandler,
    resetPasswordHandler,
    signupHandler,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validateRequest } from "../middlewares/validate.middleware.js";
import {
    forgotPasswordSchema,
    loginSchema,
    resetPasswordSchema,
    signupSchema,
} from "../validators/auth.validator.js";

const authRouter = Router();

authRouter.post(
    "/signup",
    validateRequest({ body: signupSchema }),
    signupHandler
);

authRouter.post(
    "/login",
    validateRequest({ body: loginSchema }),
    loginHandler
);

authRouter.get("/me", authenticate, meHandler);

// authRouter.post(
//     "/forgot-password",
//     validateRequest({ body: forgotPasswordSchema }),
//     forgotPasswordHandler
// );

// authRouter.post(
//     "/reset-password",
//     validateRequest({ body: resetPasswordSchema }),
//     resetPasswordHandler
// );

authRouter.post(
    "/logout",authenticate,
    logoutUser
);
export { authRouter };
