import { IssuePriority, IssueStatus, PrismaClient, TripStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [it, facilities, transport, electrical] = await Promise.all(
    [
      ["IT Support", "IT", "WiFi, labs, login, network, and software issues"],
      ["Facilities", "FAC", "Classrooms, hostel, furniture, plumbing, and cleanliness"],
      ["Transport", "TRN", "Campus Transit AI operations, routes, and bus alerts"],
      ["Electrical", "ELEC", "Power, lighting, fans, and safety-critical electrical work"]
    ].map(([name, code, description]) =>
      prisma.department.upsert({
        where: { code },
        update: { name, description },
        create: { name, code, description }
      })
    )
  );

  const cse = await prisma.building.upsert({
    where: { code: "CSE" },
    update: {},
    create: {
      name: "Computer Science Block",
      code: "CSE",
      rooms: {
        create: [
          { roomNumber: "CSE-LAB-3", floor: "3" },
          { roomNumber: "CSE-204", floor: "2" }
        ]
      }
    }
  });

  const room = await prisma.room.findUnique({ where: { roomNumber: "CSE-LAB-3" } });

  const [admin, student, driver] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@campusfix.ai" },
      update: { role: UserRole.ADMIN },
      create: {
        clerkId: "seed-admin",
        email: "admin@campusfix.ai",
        name: "Aarav Admin",
        role: UserRole.ADMIN,
        departmentId: facilities.id
      }
    }),
    prisma.user.upsert({
      where: { email: "student@campusfix.ai" },
      update: { role: UserRole.STUDENT },
      create: {
        clerkId: "seed-student",
        email: "student@campusfix.ai",
        name: "Mira Student",
        role: UserRole.STUDENT
      }
    }),
    prisma.user.upsert({
      where: { email: "driver@campusfix.ai" },
      update: { role: UserRole.DRIVER },
      create: {
        clerkId: "seed-driver",
        email: "driver@campusfix.ai",
        name: "Neha Driver",
        role: UserRole.DRIVER,
        departmentId: transport.id
      }
    })
  ]);

  await prisma.issue.upsert({
    where: { id: "seed-wifi-hostel" },
    update: {},
    create: {
      id: "seed-wifi-hostel",
      title: "WiFi not working in CSE Lab 3",
      description: "The lab WiFi has been down since the first period and students cannot submit assignments.",
      roomNumber: "CSE-LAB-3",
      buildingName: cse.name,
      category: "WiFi",
      status: IssueStatus.IN_PROGRESS,
      priority: IssuePriority.MEDIUM,
      aiCategory: "WiFi",
      aiDepartment: "IT Support",
      aiUrgency: IssuePriority.MEDIUM,
      aiConfidence: 0.92,
      aiExplanation: "Network and WiFi terms point to IT Support with medium urgency.",
      reporterId: student.id,
      departmentId: it.id,
      roomId: room?.id,
      comments: {
        create: {
          body: "Several systems in the lab are affected.",
          userId: student.id
        }
      },
      adminNotes: {
        create: {
          body: "Assigned to network desk for access point inspection.",
          adminId: admin.id
        }
      }
    }
  });

  await prisma.issue.upsert({
    where: { id: "seed-water-leak" },
    update: {},
    create: {
      id: "seed-water-leak",
      title: "Water leak near staircase",
      description: "Water is leaking near the staircase and the floor is slippery.",
      roomNumber: "CSE-204",
      buildingName: cse.name,
      category: "Plumbing",
      status: IssueStatus.PENDING,
      priority: IssuePriority.HIGH,
      aiCategory: "Plumbing",
      aiDepartment: "Facilities",
      aiUrgency: IssuePriority.HIGH,
      aiConfidence: 0.89,
      aiExplanation: "Leak and slippery floor indicate facilities issue with safety risk.",
      reporterId: student.id,
      departmentId: facilities.id
    }
  });

  const route = await prisma.route.upsert({
    where: { code: "R1" },
    update: {},
    create: {
      code: "R1",
      name: "Campus Transit AI - North Loop",
      startPoint: "Main Gate",
      endPoint: "CSE Block",
      stops: {
        create: [
          { name: "Main Gate", sequence: 1, latitude: 28.6139, longitude: 77.209 },
          { name: "Library", sequence: 2, latitude: 28.616, longitude: 77.212 },
          { name: "CSE Block", sequence: 3, latitude: 28.619, longitude: 77.215 }
        ]
      }
    }
  });

  const bus = await prisma.bus.upsert({
    where: { registrationNo: "CF-01-AI" },
    update: { routeId: route.id },
    create: {
      name: "Campus Transit Shuttle 01",
      registrationNo: "CF-01-AI",
      capacity: 42,
      routeId: route.id
    }
  });

  const trip = await prisma.trip.create({
    data: {
      busId: bus.id,
      driverId: driver.id,
      status: TripStatus.ACTIVE,
      startedAt: new Date(),
      etaMinutes: 8
    }
  });

  await prisma.busLocation.create({
    data: {
      busId: bus.id,
      tripId: trip.id,
      driverId: driver.id,
      latitude: 28.616,
      longitude: 77.212,
      speedKph: 22,
      heading: 85,
      etaMinutes: 8
    }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
