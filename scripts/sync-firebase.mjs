import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQwH7hsyYeK1cSZT6x4FTExXysxh1HTQU",
  authDomain: "it-inventory-77f15.firebaseapp.com",
  projectId: "it-inventory-77f15",
  storageBucket: "it-inventory-77f15.firebasestorage.app",
  messagingSenderId: "365473003393",
  appId: "1:365473003393:web:4fa10dc4248129e8721a80",
  measurementId: "G-6ZMWX6RKPK"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const users = [
  {
    id: "u-1",
    name: "Alex Rivera",
    username: "admin",
    password: "admin",
    role: "admin",
    email: "alex.rivera@northwind.co",
    department: "IT Operations",
    title: "IT Administrator",
    location: "San Francisco, HQ",
    status: "active",
    deviceCount: 2,
    assignedDeviceIds: ["d-2", "d-8"],
    assignedDevices: [
      {
        id: "d-2",
        name: "Dell XPS 15",
        type: "laptop",
        serialNumber: "5CD3190Q9B",
        status: "assigned",
        model: "Core i7 / 32GB",
        purchaseDate: "2023-09-04",
        assignedAt: "2024-03-01T08:00:00Z"
      },
      {
        id: "d-8",
        name: "Apple Magic Keyboard with Touch ID",
        type: "keyboard",
        serialNumber: "MK2C3LL/A-8821",
        status: "assigned",
        model: "Touch ID Extended",
        purchaseDate: "2024-03-01",
        assignedAt: "2024-03-01T08:00:00Z"
      }
    ]
  },
  {
    id: "u-2",
    name: "Jordan Lee",
    username: "user",
    password: "user",
    role: "user",
    email: "jordan.lee@northwind.co",
    department: "Design",
    title: "Product Designer",
    location: "Remote — Austin",
    status: "active",
    deviceCount: 1,
    assignedDeviceIds: ["d-1"],
    assignedDevices: [
      {
        id: "d-1",
        name: 'MacBook Pro 14"',
        type: "laptop",
        serialNumber: "C02XL0ABJGH5",
        status: "assigned",
        model: "M3 Pro / 36GB",
        purchaseDate: "2024-02-11",
        assignedAt: "2024-02-15T09:00:00Z"
      }
    ]
  },
  {
    id: "u-3",
    name: "Priya Nair",
    username: "priya",
    password: "user",
    role: "user",
    email: "priya.nair@northwind.co",
    department: "Engineering",
    title: "Backend Engineer",
    location: "New York, East",
    status: "active",
    deviceCount: 1,
    assignedDeviceIds: ["d-3"],
    assignedDevices: [
      {
        id: "d-3",
        name: "Dell UltraSharp 27",
        type: "monitor",
        serialNumber: "CN0F8G2H3JK4",
        status: "assigned",
        model: "U2723QE 4K",
        purchaseDate: "2023-05-20",
        assignedAt: "2024-01-10T11:00:00Z"
      }
    ]
  },
  {
    id: "u-4",
    name: "Marcus Chen",
    username: "marcus",
    password: "user",
    role: "user",
    email: "marcus.chen@northwind.co",
    department: "Sales",
    title: "Account Executive",
    location: "Remote — Seattle",
    status: "active",
    deviceCount: 1,
    assignedDeviceIds: ["d-7"],
    assignedDevices: [
      {
        id: "d-7",
        name: "Dell OptiPlex 7010",
        type: "desktop",
        serialNumber: "7XK2M9P4RST5",
        status: "assigned",
        model: "i7 / 32GB",
        purchaseDate: "2022-08-14",
        assignedAt: "2024-02-01T10:00:00Z"
      }
    ]
  },
  {
    id: "u-5",
    name: "Sofia Martinez",
    username: "sofia",
    password: "user",
    role: "user",
    email: "sofia.martinez@northwind.co",
    department: "Marketing",
    title: "Content Lead",
    location: "San Francisco, HQ",
    status: "active",
    deviceCount: 0,
    assignedDeviceIds: [],
    assignedDevices: []
  }
];

const rooms = [
  {
    id: "room-1",
    name: "Server & Network Hub",
    code: "SRV-01",
    type: "server-room",
    floor: "Floor 1",
    capacity: 2,
    color: "amber",
    description: "Restricted data center rack, firewalls, switches, and backup UPS units.",
    adminOnly: true,
    x: 1,
    y: 1,
    w: 3,
    h: 2
  },
  {
    id: "room-2",
    name: "Executive Boardroom",
    code: "CONF-A",
    type: "conference",
    floor: "Floor 2",
    capacity: 14,
    color: "blue",
    description: "Main conference room with 4K presentation display, video bar, and conference docks.",
    adminOnly: false,
    x: 4,
    y: 1,
    w: 5,
    h: 2
  },
  {
    id: "room-3",
    name: "Engineering Open Space",
    code: "ENG-B",
    type: "office",
    floor: "Floor 2",
    capacity: 24,
    color: "indigo",
    description: "Developer workstations, dual 4K monitors, ergonomic mice, and mechanical keyboards.",
    adminOnly: false,
    x: 9,
    y: 1,
    w: 4,
    h: 4
  },
  {
    id: "room-4",
    name: "Design Studio & Lab",
    code: "DSGN-C",
    type: "breakout",
    floor: "Floor 2",
    capacity: 8,
    color: "violet",
    description: "Creative team creative suite with color-accurate Studio Displays and Mac Studios.",
    adminOnly: false,
    x: 1,
    y: 3,
    w: 4,
    h: 2
  },
  {
    id: "room-5",
    name: "IT Support & Staging Depot",
    code: "STG-DEPOT",
    type: "storage",
    floor: "Floor 1",
    capacity: 4,
    color: "emerald",
    description: "Hardware provisioning, replacement chargers, loaner laptops, and backup inventory.",
    adminOnly: false,
    x: 5,
    y: 3,
    w: 4,
    h: 2
  }
];

const devices = [
  {
    id: "d-1",
    name: 'MacBook Pro 14"',
    type: "laptop",
    serialNumber: "C02XL0ABJGH5",
    status: "assigned",
    assignedTo: "u-2",
    model: "M3 Pro / 36GB",
    purchaseDate: "2024-02-11",
    notes: "Assigned to Product Designer."
  },
  {
    id: "d-2",
    name: "Dell XPS 15",
    type: "laptop",
    serialNumber: "5CD3190Q9B",
    status: "assigned",
    assignedTo: "u-1",
    model: "Core i7 / 32GB",
    purchaseDate: "2023-09-04",
    notes: "Primary administrator workstation."
  },
  {
    id: "d-3",
    name: "Dell UltraSharp 27",
    type: "monitor",
    serialNumber: "CN0F8G2H3JK4",
    status: "assigned",
    assignedTo: "u-3",
    model: "U2723QE 4K",
    purchaseDate: "2023-05-20",
    notes: "Engineering multi-display setup."
  },
  {
    id: "d-4",
    name: "iPhone 15 Pro",
    type: "phone",
    serialNumber: "DNQX19920PL3",
    status: "available",
    assignedTo: null,
    model: "256GB Titanium",
    purchaseDate: "2024-01-15",
    notes: "Corporate testing and staging line."
  },
  {
    id: "d-5",
    name: "iPad Air",
    type: "tablet",
    serialNumber: "DMPTL2MNPQR3",
    status: "maintenance",
    assignedTo: null,
    model: "M2 / 128GB",
    purchaseDate: "2023-11-30",
    notes: "Screen replacement in progress."
  },
  {
    id: "d-6",
    name: "Logitech MX Master 3S",
    type: "mouse",
    serialNumber: "2145LZ8QWE",
    status: "available",
    assignedTo: null,
    model: "Wireless Mouse",
    purchaseDate: "2024-03-02",
    notes: "Ready for deployment."
  },
  {
    id: "d-7",
    name: "Dell OptiPlex 7010",
    type: "desktop",
    serialNumber: "7XK2M9P4RST5",
    status: "assigned",
    assignedTo: "u-4",
    model: "i7 / 32GB",
    purchaseDate: "2022-08-14",
    notes: "Sales floor workstation."
  },
  {
    id: "d-8",
    name: "Cisco Catalyst 9200",
    type: "network",
    serialNumber: "FCW2245L0GH",
    status: "available",
    assignedTo: null,
    roomId: "room-1",
    location: "Server & Network Hub",
    model: "48-Port Switch",
    purchaseDate: "2023-02-28",
    notes: "Standby core switch."
  },
  {
    id: "d-9",
    name: "Dell PowerEdge R750",
    type: "server",
    serialNumber: "SVR9982KLMN",
    status: "assigned",
    assignedTo: "u-1",
    roomId: "room-1",
    location: "Server & Network Hub",
    model: "Dual Xeon / 128GB",
    purchaseDate: "2022-12-05",
    notes: "Primary app server."
  },
  {
    id: "d-10",
    name: "Studio Display",
    type: "monitor",
    serialNumber: "H9J8K7L6M5N4",
    status: "available",
    assignedTo: null,
    roomId: "room-4",
    location: "Design Studio & Lab",
    model: "27-inch 5K Retina",
    purchaseDate: "2023-10-12",
    notes: "Color-accurate 5K display."
  }
];

const tickets = [
  {
    id: "t-1",
    userId: "u-3",
    deviceId: "d-10",
    deviceRequested: "Studio Display",
    reason: "Second monitor for compiling and debugging on larger surface.",
    severity: "medium",
    priority: "medium",
    status: "open",
    createdAt: "2026-08-20",
    updatedAt: new Date().toISOString(),
    replyCount: 2,
    lastReplyAt: "2026-08-21T14:30:00Z",
    lastReplyBy: "Alex Rivera",
    lastReplyRole: "admin",
    lastReplyPreview: "Approved for staging. Will configure in Design Lab tomorrow.",
    messages: [
      {
        id: "msg-1",
        senderId: "u-3",
        senderName: "Priya Nair",
        senderRole: "user",
        content: "Hi IT team, could I request this display for my workstation?",
        createdAt: "2026-08-20T10:15:00Z"
      },
      {
        id: "msg-2",
        senderId: "u-1",
        senderName: "Alex Rivera",
        senderRole: "admin",
        content: "Approved for staging. Will configure in Design Lab tomorrow.",
        createdAt: "2026-08-21T14:30:00Z"
      }
    ]
  },
  {
    id: "t-2",
    userId: "u-4",
    deviceId: "d-4",
    deviceRequested: "iPhone 15 Pro",
    reason: "Field sales device to replace aging personal phone.",
    severity: "high",
    priority: "high",
    status: "open",
    createdAt: "2026-08-22",
    updatedAt: new Date().toISOString(),
    replyCount: 1,
    lastReplyAt: "2026-08-22T09:00:00Z",
    lastReplyBy: "Marcus Chen",
    lastReplyRole: "user",
    lastReplyPreview: "Traveling next Tuesday for on-site client presentations.",
    messages: [
      {
        id: "msg-3",
        senderId: "u-4",
        senderName: "Marcus Chen",
        senderRole: "user",
        content: "Traveling next Tuesday for on-site client presentations. Need active corporate line.",
        createdAt: "2026-08-22T09:00:00Z"
      }
    ]
  }
];

const spending = [
  {
    year: "2026",
    monthlySpending: [4200, 3100, 5800, 4600, 7200, 6400, 8100, 5300, 0, 0, 0, 0],
    annualBudget: 84000,
    updatedAt: new Date().toISOString()
  },
  {
    year: "2025",
    monthlySpending: [3800, 4100, 3500, 4900, 5600, 5200, 6100, 4700, 5900, 6200, 6800, 7300],
    annualBudget: 80000,
    updatedAt: new Date().toISOString()
  }
];

async function syncAll() {
  console.log("Starting Firebase full sync...");

  // Try signing in with Firebase Auth in case rules require authentication
  try {
    await signInWithEmailAndPassword(auth, "alex.rivera@northwind.co", "welcome123");
    console.log("Authenticated with Firebase Auth as Alex Rivera (admin).");
  } catch (authErr) {
    console.log("Authentication note:", authErr.message);
  }

  // 1. Sync users with full names, titles, departments to 'users' and 'Users'
  for (const u of users) {
    console.log(`Writing user ${u.name} (${u.id})...`);
    await setDoc(doc(db, "users", u.id), u, { merge: true });
    await setDoc(doc(db, "Users", u.id), u, { merge: true });

    for (const dev of u.assignedDevices) {
      await setDoc(doc(db, "users", u.id, "devices", dev.id), dev, { merge: true });
      await setDoc(doc(db, "Users", u.id, "devices", dev.id), dev, { merge: true });
    }
  }

  // 2. Sync rooms to 'officeFormat' and 'office_rooms'
  for (const r of rooms) {
    console.log(`Writing room ${r.name} (${r.id}) to officeFormat...`);
    await setDoc(doc(db, "officeFormat", r.id), r, { merge: true });
    await setDoc(doc(db, "office_rooms", r.id), r, { merge: true });
  }

  // 3. Sync devices
  for (const d of devices) {
    console.log(`Writing device ${d.name} (${d.id})...`);
    await setDoc(doc(db, "devices", d.id), d, { merge: true });
  }

  // 4. Sync tickets and messages subcollection
  for (const t of tickets) {
    console.log(`Writing ticket ${t.id} (${t.deviceRequested}) with replies...`);
    await setDoc(doc(db, "tickets", t.id), t, { merge: true });
    for (const msg of t.messages) {
      await setDoc(doc(db, "tickets", t.id, "messages", msg.id), msg, { merge: true });
    }
  }

  // 5. Sync spending
  for (const s of spending) {
    console.log(`Writing spending for ${s.year}...`);
    await setDoc(doc(db, "spending", s.year), s, { merge: true });
  }

  console.log("All collections synced successfully!");
  process.exit(0);
}

syncAll().catch((err) => {
  console.error("Sync error:", err);
  process.exit(1);
});
