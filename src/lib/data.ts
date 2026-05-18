import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { demoBuses, demoIssues, kpis } from "./demo-data";
import type { SessionUser } from "./types";

export async function getDashboardData(user: SessionUser) {
  if (!process.env.DATABASE_URL) {
    return {
      kpis,
      issues: demoIssues,
      notifications: [
        { id: "demo-1", title: "Realtime ready", body: "Socket.IO will stream votes, comments, status changes, and bus GPS." },
        { id: "demo-2", title: "QR reporting", body: "Try /report?room=CSE-LAB-3 to prefill location fields." }
      ]
    };
  }

  const issueWhere = user.role === UserRole.STUDENT ? { OR: [{ reporterId: user.id }, { isAnonymous: false }] } : {};

  const [issues, notifications, openCount, fixedCount] = await Promise.all([
    prisma.issue.findMany({
      where: issueWhere,
      include: { reporter: true, _count: { select: { upvotes: true, comments: true } } },
      orderBy: { createdAt: "desc" },
      take: 20
    }),
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.issue.count({ where: { status: { in: ["PENDING", "IN_PROGRESS", "ESCALATED"] } } }),
    prisma.issue.count({ where: { status: "FIXED" } })
  ]).catch(() => [[], [], 0, 0] as const);

  if (!issues.length) {
    return {
      kpis,
      issues: demoIssues,
      notifications: [
        { id: "demo-1", title: "Realtime ready", body: "Socket.IO will stream votes, comments, status changes, and bus GPS." },
        { id: "demo-2", title: "QR reporting", body: "Try /report?room=CSE-LAB-3 to prefill location fields." }
      ]
    };
  }

  return {
    kpis: [
      { label: "Open issues", value: String(openCount), trend: "pending, active, escalated" },
      { label: "Fixed issues", value: String(fixedCount), trend: "proof-ready workflow" },
      { label: "My role", value: user.role, trend: "Clerk RBAC" },
      { label: "Realtime", value: "On", trend: "Socket.IO" }
    ],
    issues: issues.map((issue) => ({
      id: issue.id,
      title: issue.title,
      category: issue.category,
      roomNumber: issue.roomNumber,
      buildingName: issue.buildingName,
      priority: issue.priority,
      status: issue.status,
      reporter: issue.isAnonymous ? "Anonymous" : (issue.reporter?.name ?? "Unknown"),
      upvotes: issue._count.upvotes,
      comments: issue._count.comments,
      createdAt: issue.createdAt.toISOString()
    })),
    notifications: notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      body: notification.body,
      createdAt: notification.createdAt.toISOString()
    }))
  };
}

export async function getAllIssues() {
  if (!process.env.DATABASE_URL) return demoIssues;

  const issues = await prisma.issue
    .findMany({
      include: { reporter: true, department: true, _count: { select: { upvotes: true, comments: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }]
    })
    .catch(() => []);

  if (!issues.length) return demoIssues;

  return issues.map((issue) => ({
    id: issue.id,
    title: issue.title,
    category: issue.category,
    roomNumber: issue.roomNumber,
    buildingName: issue.buildingName,
    priority: issue.priority,
    status: issue.status,
    reporter: issue.isAnonymous ? "Anonymous" : (issue.reporter?.name ?? "Unknown"),
    department: issue.department?.name,
    upvotes: issue._count.upvotes,
    comments: issue._count.comments
  }));
}

export async function getIssueById(id: string) {
  if (!process.env.DATABASE_URL) return null;

  return prisma.issue
    .findUnique({
      where: { id },
      include: {
        reporter: true,
        department: true,
        comments: { include: { user: true }, orderBy: { createdAt: "desc" } },
        adminNotes: { include: { admin: true }, orderBy: { createdAt: "desc" } },
        _count: { select: { upvotes: true, comments: true } }
      }
    })
    .catch(() => null);
}

export async function getRoomPrefill(roomNumber: string) {
  if (!roomNumber) return null;
  return prisma.room
    .findUnique({ where: { roomNumber }, include: { building: true } })
    .then((room) => room && { roomNumber: room.roomNumber, buildingName: room.building.name })
    .catch(() => {
      if (roomNumber === "CSE-LAB-3") return { roomNumber, buildingName: "Computer Science Block" };
      return { roomNumber, buildingName: roomNumber.split("-")[0] || "Campus Building" };
    });
}

export async function getBusFeed() {
  if (!process.env.DATABASE_URL) return demoBuses;

  const buses = await prisma.bus
    .findMany({
      include: {
        route: { include: { stops: { orderBy: { sequence: "asc" } } } },
        trips: { orderBy: { createdAt: "desc" }, take: 1, include: { driver: true, locations: { orderBy: { createdAt: "desc" }, take: 1 } } }
      }
    })
    .catch(() => []);

  if (!buses.length) return demoBuses;

  return buses.map((bus) => {
    const trip = bus.trips[0];
    const location = trip?.locations[0];
    return {
      id: bus.id,
      tripId: trip?.id,
      name: bus.name,
      registrationNo: bus.registrationNo,
      route: bus.route?.name ?? "Unassigned route",
      driver: trip?.driver.name ?? "Unassigned",
      status: trip?.status ?? "IDLE",
      latitude: location?.latitude ?? bus.route?.stops[0]?.latitude ?? 28.616,
      longitude: location?.longitude ?? bus.route?.stops[0]?.longitude ?? 77.212,
      speedKph: location?.speedKph ?? 0,
      etaMinutes: location?.etaMinutes ?? trip?.etaMinutes ?? 0,
      stops: bus.route?.stops.map((stop) => ({ name: stop.name, latitude: stop.latitude, longitude: stop.longitude })) ?? [],
      updatedAt: location ? location.createdAt.toLocaleTimeString() : "waiting"
    };
  });
}

export async function getAdminLookups() {
  if (!process.env.DATABASE_URL) return { departments: [], routes: [], drivers: [], buses: [] };

  const [departments, routes, drivers, buses] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.route.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: "DRIVER" }, orderBy: { name: "asc" } }),
    prisma.bus.findMany({ orderBy: { name: "asc" } })
  ]).catch(() => [[], [], [], []] as const);

  return { departments, routes, drivers, buses };
}
