import axios from "axios";

const BASE_URL =
  process.env.REACT_APP_API_URL?.trim() || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export type AttemptPayload = {
  student_id: string;
  item_id: number;
  is_correct: boolean;                
  response: string | null;            
  time_ms: number;
  hints_used: number;
  subject?: "matematica" | "castellano";
};

export function sendAttempt(payload: AttemptPayload) {
  return api.post("/attempts", payload);
}

export async function getProgress(student_id: string, subject: string) {
  const { data } = await api.get("/progress", { params: { student_id, subject } });
  return data;
}