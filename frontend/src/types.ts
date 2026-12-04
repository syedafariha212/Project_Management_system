export type Role = "STUDENT" | "FACULTY" | "ADMIN";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
  role: Role;
  createdAt?: string;
}

export interface ApiResponse {
  message: string;
  user?: PublicUser;
  token?: string;
}

export interface AcademicOverview {
  message: string;
  summary: {
    currentSemester: number | null;
    totalSubjects: number;
    sgpa: number | null;
    cgpa: number | null;
    completedCredits: number;
    pendingCredits: number;
  };
  subjectPerformance: Array<{
    subjectId: string;
    name: string;
    code: string;
    credits: number;
    grade: string | null;
    status: string;
  }>;
  recentMarks: Array<{
    subjectName: string;
    subjectCode: string;
    ia1: number | null;
    ia2: number | null;
    assignment: number | null;
    practical: number | null;
  }>;
  upcomingExaminations: Array<{
    id: string;
    title: string;
    subjectName: string;
    subjectCode: string;
    type: "INTERNAL" | "SEMESTER";
    date: string;
    startTime: string;
    durationMinutes: number;
    venue: string;
  }>;
}
