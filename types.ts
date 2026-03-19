
export enum AppView {
  DASHBOARD = 'DASHBOARD',
  CV_BUILDER = 'CV_BUILDER',
  CONSULTANT = 'CONSULTANT',
  LEARNING = 'LEARNING',
  WRITER = 'WRITER',
  ADMIN_PANEL = 'ADMIN_PANEL',
  SETTINGS = 'SETTINGS'
}

export interface User {
  name: string;
  email: string;
  avatar?: string;
}

export type OutputFormat = 'text' | 'audio' | 'video' | 'pdf' | 'infographic';

export interface CVData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  summary: string;
  passportPhotoUrl?: string;
  experience: { company: string; role: string; period: string; desc: string }[];
  education: { school: string; degree: string; startYear: string; endYear: string; qualification: string }[];
  skills: string[];
  hobbies: string;
  references: { name: string; relationship: string; contact: string }[];
  signatureUrl?: string;
}

export interface AdvisorSession {
  topic: string;
  messages: { role: 'user' | 'model'; content: string }[];
}

export interface LearningTrack {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Expert';
  duration: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}
