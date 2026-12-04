// ------------------------------------------------------------
// shared/types.ts
// Types used by BOTH the server and the browser code.
// Sharing them means the server and browser always agree on
// what the data looks like - TypeScript warns us if they don't.
// ------------------------------------------------------------

// The user info we send to the browser (never includes the password!)
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
  role: "STUDENT" | "FACULTY" | "ADMIN";
  createdAt?: string;
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
}

// What the browser sends to POST /api/login
export interface LoginBody {
  email: string;
  password: string;
}

// What the browser sends to PUT /api/account
export interface UpdateAccountBody {
  id: string;
  email: string;
  dept: string;
  currentPassword: string;
}

// Every reply from our API has a message, and sometimes a user
export interface ApiResponse {
  message: string;
  user?: PublicUser; // "?" means this field is optional
  token?: string;
}

export interface AcademicOverviewResponse {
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
