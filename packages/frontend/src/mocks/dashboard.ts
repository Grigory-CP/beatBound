// Placeholder data for the parent and teacher dashboards. Nothing here comes
// from the backend yet: when the API is wired up, replace these objects with
// fetched data of the same shape.

export interface DayPractice {
  day: string; // "Mon" … "Sun"
  minutes: number;
}

export interface ParentDashboardData {
  parentInitials: string;
  childName: string;
  newBadge: string | null;
  stats: {
    practiceMinutes: number;
    accuracy: number; // percent
    lessons: number;
    streakDays: number;
  };
  week: DayPractice[];
  practiceSchedule: string;
}

export type ClassroomIcon = "music" | "star" | "target";

export interface ClassroomSummary {
  id: number;
  name: string;
  studentCount: number;
  schedule: string;
  weeklyAccuracy: number; // percent
  icon: ClassroomIcon;
}

export interface TeacherDashboardData {
  teacherName: string;
  teacherInitials: string;
  stats: {
    activeStudents: number;
    avgPracticeMinutes: number;
    classAccuracy: number; // percent
    lessonsDone: number;
  };
  classrooms: ClassroomSummary[];
}

export const parentDashboardMock: ParentDashboardData = {
  parentInitials: "AK",
  childName: "Nova",
  newBadge: "Rhythm Ranger",
  stats: {
    practiceMinutes: 48,
    accuracy: 88,
    lessons: 6,
    streakDays: 6
  },
  week: [
    { day: "Mon", minutes: 7 },
    { day: "Tue", minutes: 11 },
    { day: "Wed", minutes: 9 },
    { day: "Thu", minutes: 13 },
    { day: "Fri", minutes: 8 },
    { day: "Sat", minutes: 0 },
    { day: "Sun", minutes: 0 }
  ],
  practiceSchedule: "Weekdays at 4:30 PM"
};

export const teacherDashboardMock: TeacherDashboardData = {
  teacherName: "Ms. Samira",
  teacherInitials: "MS",
  stats: {
    activeStudents: 28,
    avgPracticeMinutes: 18,
    classAccuracy: 82,
    lessonsDone: 74
  },
  classrooms: [
    {
      id: 1,
      name: "Rhythm Explorers",
      studentCount: 12,
      schedule: "Mon & Wed · 3:30 PM",
      weeklyAccuracy: 84,
      icon: "music"
    },
    {
      id: 2,
      name: "Melody Makers",
      studentCount: 9,
      schedule: "Tuesday · 4:00 PM",
      weeklyAccuracy: 79,
      icon: "star"
    },
    {
      id: 3,
      name: "Sound Scouts",
      studentCount: 7,
      schedule: "Thursday · 3:30 PM",
      weeklyAccuracy: 86,
      icon: "target"
    }
  ]
};
