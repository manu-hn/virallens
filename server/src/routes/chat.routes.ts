
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { createChatResponse } from "../controllers/chat.controller.js";

const chatRouter = Router();

chatRouter.post("/", authenticate, createChatResponse);

export default chatRouter;
