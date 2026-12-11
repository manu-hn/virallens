import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import documentRouter from "./document.routes.js";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/document", documentRouter);

export { apiRouter };
