import { IssuePriority, IssueStatus, TripStatus } from "@prisma/client";

export const kpis = [
  { label: "Open issues", value: "128", trend: "+12 today" },
  { label: "Fixed this week", value: "342", trend: "18% faster" },
  { label: "Live buses", value: "14", trend: "2 delayed" },
  { label: "Avg ETA", value: "8m", trend: "Campus Transit AI" }
];

export const demoIssues = [
  {
    id: "seed-wifi-hostel",
    title: "WiFi not working in CSE Lab 3",
    category: "WiFi",
    roomNumber: "CSE-LAB-3",
    buildingName: "Computer Science Block",
    priority: IssuePriority.MEDIUM,
    status: IssueStatus.IN_PROGRESS,
    reporter: "Mira Student",
    upvotes: 24,
    comments: 6,
    createdAt: "2026-05-09T08:00:00.000Z"
  },
  {
    id: "seed-water-leak",
    title: "Water leak near staircase",
    category: "Plumbing",
    roomNumber: "CSE-204",
    buildingName: "Computer Science Block",
    priority: IssuePriority.HIGH,
    status: IssueStatus.PENDING,
    reporter: "Anonymous",
    upvotes: 18,
    comments: 3,
    createdAt: "2026-05-09T07:35:00.000Z"
  }
];

export const demoBuses = [
  {
    id: "bus-1",
    name: "Campus Transit Shuttle 01",
    registrationNo: "CF-01-AI",
    route: "Campus Transit AI - North Loop",
    driver: "Neha Driver",
    status: TripStatus.ACTIVE,
    latitude: 28.616,
    longitude: 77.212,
    speedKph: 22,
    etaMinutes: 8,
    stops: [
      { name: "Main Gate", latitude: 28.6139, longitude: 77.209 },
      { name: "Library", latitude: 28.616, longitude: 77.212 },
      { name: "CSE Block", latitude: 28.619, longitude: 77.215 }
    ],
    updatedAt: "live"
  },
  {
    id: "bus-2",
    name: "Campus Transit Shuttle 04",
    registrationNo: "CF-04-AI",
    route: "Hostel Express",
    driver: "Ishaan Driver",
    status: TripStatus.DELAYED,
    latitude: 28.619,
    longitude: 77.215,
    speedKph: 8,
    etaMinutes: 14,
    stops: [],
    updatedAt: "3 min ago"
  }
];
