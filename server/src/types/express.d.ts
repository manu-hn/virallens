import type { AuthenticatedUserContext } from "./auth.types.js";

declare module "express-serve-static-core" {
    interface Request {
        user?: AuthenticatedUserContext | undefined;
    }
}
