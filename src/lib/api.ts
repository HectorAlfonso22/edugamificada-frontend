import axios from "axios";

let authFailureHandler: ((message?: string) => void) | null = null;
let authFailureTriggered = false;

const shouldHandleUnauthorized = (url?: string) => {
  const path = String(url || "");
  return !path.includes("/auth/login") && !path.includes("/auth/register");
};

const BASE_URL =
  process.env.REACT_APP_API_URL?.trim() || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: BASE_URL,
  // La generación de preguntas por IA puede tardar más; aumentamos el timeout.
  timeout: 30000,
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
  unit_key?: string;
  difficulty?: string;
  evaluation_mode?: string;
  accepted_answers?: string[];
  rubric?: string;
};

export type TeacherQuestion = {
  id: number;
  subject: Subject;
  prompt: string;
  options: string[];
  answer: string;
  unit_key?: string | null;
  difficulty?: string | null;
  evaluation_mode?: string | null;
  accepted_answers?: string[];
  rubric?: string | null;
  created_at?: string;
};

export type TeacherAssignmentPayload = {
  student_id: string;
  subject: Subject;
  unit_key: string;
  title: string;
  target_attempts: number;
  difficulty?: string;
  notes?: string;
};

export type TeacherAssignment = {
  id: number;
  student_id: string;
  student_name?: string;
  subject: Subject;
  unit_key: string;
  unit_name: string;
  title: string;
  target_attempts: number;
  completed_attempts: number;
  difficulty?: string | null;
  notes?: string | null;
  status: string;
  created_at?: string | null;
  last_progress_at?: string | null;
};

export type TeacherNote = {
  id: number;
  student_id: string;
  student_name?: string;
  note: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TeacherQuestionSuggestionPayload = {
  subject: Subject;
  unit_key: string;
  difficulty?: string;
  objective?: string;
  count?: number;
};

export type UnitProgressRow = {
  subject: Subject;
  unit_key: string;
  unit_name: string;
  total_attempts: number;
  correct_attempts: number;
  accuracy: number;
  p_mastery: number;
  status: string;
  updated_at?: string | null;
};

export type StudentMission = {
  code: string;
  title: string;
  description: string;
  unit_key?: string | null;
  unit_name?: string | null;
  subject: Subject;
  progress: number;
  target: number;
  metric: "attempts" | "mastery" | string;
  status: "active" | "completed" | string;
};

export type TeacherDashboard = {
  overview: {
    total_students: number;
    active_assignments: number;
    completed_assignments: number;
    teacher_notes: number;
  };
  activity_last_7_days: { date: string; attempts: number }[];
  students_overview: {
    student_id: string;
    student_name: string;
    last_answer_at?: string | null;
    subjects: Record<string, { accuracy: number; total_attempts: number }>;
  }[];
  alerts: {
    at_risk: { student_id: string; student_name: string; subjects: string[] }[];
    inactive: { student_id: string; student_name: string; reason: string }[];
  };
  units_summary: {
    subject: Subject;
    unit_key: string;
    unit_name: string;
    students: number;
    accuracy_avg: number;
    mastery_avg: number;
  }[];
  heatmap: {
    student_id: string;
    student_name: string;
    subject: Subject;
    unit_key: string;
    unit_name: string;
    accuracy: number;
    p_mastery: number;
    status: string;
  }[];
  recommendations: string[];
};

export type StudentError = {
  created_at?: string | null;
  answer_text?: string | null;
  item_id: number;
  subject?: string | null;
  prompt?: string | null;
};

export type StudentProfile = {
  user: AuthUser;
  profile: {
    avatar?: string | null;
    friend_code?: string | null;
    bio?: string | null;
    is_self: boolean;
    is_friend: boolean;
    achievements_count: number;
    shared_streaks_count: number;
  };
};

export type FriendRequest = {
  id: number;
  requester_id: string;
  display_name: string;
  avatar?: string | null;
  friend_code?: string | null;
  created_at?: string | null;
};

export type FriendItem = {
  id: number;
  friend_id: string;
  friend_name: string;
  avatar?: string | null;
  friend_code?: string | null;
  created_at?: string | null;
};

export type SharedStreak = {
  id: number;
  title: string;
  friend_id: string;
  friend_name: string;
  friend_avatar?: string | null;
  current_streak: number;
  best_streak: number;
  created_at?: string | null;
};

export const setAuthToken = (token?: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    authFailureTriggered = false;
  } else {
    delete api.defaults.headers.common.Authorization;
    authFailureTriggered = false;
  }
};

export const setAuthFailureHandler = (handler: ((message?: string) => void) | null) => {
  authFailureHandler = handler;
  authFailureTriggered = false;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const detail =
      typeof error?.response?.data?.detail === "string"
        ? error.response.data.detail
        : undefined;
    const requestUrl = error?.config?.url as string | undefined;

    if (
      status === 401 &&
      shouldHandleUnauthorized(requestUrl) &&
      authFailureHandler &&
      !authFailureTriggered
    ) {
      authFailureTriggered = true;
      authFailureHandler(detail || "Tu sesion ya no es valida.");
    }

    return Promise.reject(error);
  }
);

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

export async function getMyProfile() {
  const { data } = await api.get<StudentProfile>("/students/me/profile");
  return data;
}

export async function updateMyProfile(payload: { display_name?: string; avatar?: string; bio?: string }) {
  const { data } = await api.put<StudentProfile>("/students/me/profile", payload);
  return data;
}

export async function getStudentProfile(student_id: string) {
  const { data } = await api.get<StudentProfile>(`/students/${student_id}/profile`);
  return data;
}

export async function listMyFriendRequests() {
  const { data } = await api.get<{ requests: FriendRequest[] }>("/students/me/friend-requests");
  return data.requests;
}

export async function createFriendRequest(friend_code: string) {
  const { data } = await api.post("/students/me/friend-requests", { friend_code });
  return data;
}

export async function acceptFriendRequest(request_id: number) {
  const { data } = await api.post(`/students/me/friend-requests/${request_id}/accept`);
  return data;
}

export async function rejectFriendRequest(request_id: number) {
  const { data } = await api.post(`/students/me/friend-requests/${request_id}/reject`);
  return data;
}

export async function listMyFriends() {
  const { data } = await api.get<{ friends: FriendItem[] }>("/students/me/friends");
  return data.friends;
}

export async function listMySharedStreaks() {
  const { data } = await api.get<{ streaks: SharedStreak[] }>("/students/me/shared-streaks");
  return data.streaks;
}

export async function createSharedStreak(payload: { friend_id: string; title?: string }) {
  const { data } = await api.post<{ streak: SharedStreak }>("/students/me/shared-streaks", payload);
  return data.streak;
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

export async function suggestTeacherQuestions(payload: TeacherQuestionSuggestionPayload) {
  const { data } = await api.post<{ suggestions: TeacherQuestion[] }>("/teacher/questions/suggest", payload);
  return data.suggestions;
}

export async function getReportSummary(student_id: string) {
  const { data } = await api.get("/reports/summary", { params: { sid: student_id } });
  return data;
}

export async function listStudents() {
  const { data } = await api.get<{ students: AuthUser[] }>("/teacher/students");
  return data.students;
}

export async function getTeacherDashboard() {
  const { data } = await api.get<TeacherDashboard>("/teacher/dashboard");
  return data;
}

export async function getStudentUnitProgress(student_id: string) {
  const { data } = await api.get<{ units: UnitProgressRow[] }>(`/teacher/students/${student_id}/unit-progress`);
  return data.units;
}

export async function getStudentUnitProgressForUser(student_id: string, subject?: Subject) {
  const { data } = await api.get<{ units: UnitProgressRow[] }>(`/students/${student_id}/unit-progress`, {
    params: { subject },
  });
  return data.units;
}

export async function getStudentMissions(student_id: string, subject: Subject) {
  const { data } = await api.get<{ missions: StudentMission[] }>(`/students/${student_id}/missions`, {
    params: { subject },
  });
  return data.missions;
}

export async function getStudentErrors(student_id: string) {
  const { data } = await api.get<{ errors: StudentError[] }>(`/teacher/students/${student_id}/errors`);
  return data.errors;
}

export async function listTeacherAssignments(student_id?: string) {
  const { data } = await api.get<{ assignments: TeacherAssignment[] }>("/teacher/assignments", {
    params: { student_id },
  });
  return data.assignments;
}

export async function createTeacherAssignment(payload: TeacherAssignmentPayload) {
  const { data } = await api.post<{ assignment: TeacherAssignment }>("/teacher/assignments", payload);
  return data.assignment;
}

export async function listTeacherNotes(student_id?: string) {
  const { data } = await api.get<{ notes: TeacherNote[] }>("/teacher/notes", {
    params: { student_id },
  });
  return data.notes;
}

export async function createTeacherNote(student_id: string, note: string) {
  const { data } = await api.post<{ note: TeacherNote }>("/teacher/notes", { student_id, note });
  return data.note;
}

export type DailyProgress = {
  attempts_today: number;
  goal: number;
  streak_days: number;
  history: { date: string; attempts: number }[];
};

export type Achievement = {
  code: string;
  title: string;
  description: string;
  earned_at?: string | null;
};

export async function getAchievements(student_id: string) {
  const { data } = await api.get<{ achievements: Achievement[] }>(
    `/students/${student_id}/achievements`
  );
  return data.achievements;
}

export async function getDailyProgress(
  student_id: string,
  subject?: Subject
): Promise<DailyProgress> {
  const { data } = await api.get("/progress/daily", {
    params: { sid: student_id, subject },
  });
  return data;
}

export async function getProgress(student_id: string, subject: string) {
  const { data } = await api.get("/progress", {
    params: { student_id, subject },
  });
  return data;
}
