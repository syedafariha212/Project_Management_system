export type Role = "STUDENT" | "FACULTY" | "ADMIN";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
  role: Role;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  createdAt?: string;
  interests?: string[];
  interestsOnboarded?: boolean;
  profileVisibility?: "public" | "private";
  showMusicStatus?: boolean;
  musicStatus?: string;
  moodStatus?: string;
}

export interface PollResult {
  question: string;
  options: Array<{ text: string; votes: number }>;
  endsAt: string;
  totalVotes: number;
  userVote: number | null;
  isExpired: boolean;
}

export interface ApiPost {
  id: string;
  author: { id: string; name: string; firstName: string; lastName: string };
  title: string;
  content: string;
  tags: string[];
  visibility: "public" | "private";
  createdAt: string;
  poll?: PollResult;
}

export interface ApiPostInput {
  title: string;
  content: string;
  tags: string[];
  visibility: "public" | "private";
  poll?: { question: string; options: string[]; endsAt: string };
}

export interface PostApiResponse extends ApiResponse {
  posts?: ApiPost[];
  post?: ApiPost;
}

export interface GlobalSearchApiResponse extends ApiResponse {
  results?: {
    people: Array<{ id: string; name: string }>;
    posts: Array<{
      id: string;
      title: string;
      excerpt: string;
      tags: string[];
      authorName: string;
      createdAt: string;
    }>;
    hashtags: string[];
  };
}

export interface PublicProfile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  interests: string[];
  createdAt?: string;
  musicStatus?: string;
  moodStatus: string;
}

export interface PublicProfileResponse extends ApiResponse {
  profile?: PublicProfile;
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
