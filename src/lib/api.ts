import axios from "axios";

const BASE_URL =
  process.env.REACT_APP_API_URL?.trim() || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export type Subject = "matematica" | "castellano";

export type AttemptPayload = {
  item_id: number;
  is_correct: boolean;
  response: string | null;
  time_ms: number;
  hints_used: number;
  subject?: Subject;
};

export type AuthUser = {
  id: string;
  email: string;
  role: "student" | "teacher";
  display_name?: string | null;
  age?: number | null;
  created_at?: string | null;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

export type RegisterPayload = {
  email: string;
  password: string;
  display_name?: string;
  role: "student" | "teacher";
  age?: number | null;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type CustomQuestionPayload = {
  subject: Subject;
  prompt: string;
  options: string[];
  answer: string;
};

export type TeacherQuestion = {
  id: number;
  subject: Subject;
  prompt: string;
  options: string[];
  answer: string;
  created_at?: string;
};

export const setAuthToken = (token?: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export function sendAttempt(payload: AttemptPayload) {
  return api.post("/attempts", payload);
}

export async function registerUser(payload: RegisterPayload) {
  const { data } = await api.post<AuthResponse>("/auth/register", payload);
  return data;
}

export async function loginUser(payload: LoginPayload) {
  const { data } = await api.post<AuthResponse>("/auth/login", payload);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get<{ user: AuthUser }>("/auth/me");
  return data.user;
}

export async function updateStudentAge(age: number) {
  const { data } = await api.put<{ user: AuthUser }>("/students/me/age", {
    age,
  });
  return data.user;
}

export async function createTeacherQuestion(payload: CustomQuestionPayload) {
  const { data } = await api.post<{ question: TeacherQuestion }>("/teacher/questions", payload);
  return data.question;
}

export async function updateTeacherQuestion(id: number, payload: CustomQuestionPayload) {
  const { data } = await api.put<{ question: TeacherQuestion }>(`/teacher/questions/${id}`, payload);
  return data.question;
}

export async function listTeacherQuestions(): Promise<TeacherQuestion[]> {
  const { data } = await api.get<{ questions: TeacherQuestion[] }>("/teacher/questions");
  return data.questions;
}

export async function deleteTeacherQuestion(id: number) {
  const { data } = await api.delete(`/teacher/questions/${id}`);
  return data;
}

export async function getReportSummary(student_id: string) {
  const { data } = await api.get("/reports/summary", { params: { sid: student_id } });
  return data;
}

export async function listStudents() {
  const { data } = await api.get<{ students: AuthUser[] }>("/teacher/students");
  return data.students;
}

export async function getProgress(student_id: string, subject: string) {
  const { data } = await api.get("/progress", {
    params: { student_id, subject },
  });
  return data;
}
