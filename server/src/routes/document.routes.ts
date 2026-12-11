import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import { uploadFilesWithMulter } from "../controllers/document.controller.js";

const documentRouter = Router();

documentRouter.post(
    "/files/upload",
    authenticate,
    upload.single("file"),
    uploadFilesWithMulter
);

export default documentRouter;