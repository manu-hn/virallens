import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/config";
import type { ApiSuccessResponse, ChatAnswerData } from "@/types/api";

export const MAX_CHAT_QUESTION_LENGTH = 2000;

export async function askDocumentQuestionApi(
  question: string
): Promise<ChatAnswerData> {
  const response = await apiRequest<ApiSuccessResponse<ChatAnswerData>>(
    API_ENDPOINTS.chat.ask,
    {
      method: "POST",
      body: { question: question.trim() },
    }
  );

  return response.data;
}
