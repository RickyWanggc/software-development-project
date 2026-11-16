import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, getDocs } from "firebase/firestore";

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
        name: 'MacBook Pro 16"',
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
    assignedDeviceIds: ["d-4"],
    assignedDevices: [
      {
        id: "d-4",
        name: "iPad Air",
        type: "tablet",
        serialNumber: "DMPXL980GHK2",
        status: "assigned",
        model: "M2 / 128GB Wi-Fi",
        purchaseDate: "2024-06-18",
        assignedAt: "2024-06-20T10:00:00Z"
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
  },
  {
    id: "room-6",
    name: "Dining",
    code: "DIN-01",
    type: "reception",
    floor: "Floor 2",
    capacity: 20,
    color: "rose",
    description: "Tables everywhere",
    adminOnly: false,
    x: 9,
    y: 5,
    w: 4,
    h: 2
  }
];

async function syncAll() {
  console.log("Starting Firebase full sync...");

  // Sync users to both 'Users' and 'users'
  for (const u of users) {
    console.log(`Writing user ${u.name} (${u.id})...`);
    await setDoc(doc(db, "Users", u.id), u, { merge: true });
    await setDoc(doc(db, "users", u.id), u, { merge: true });

    // Also write subcollections
    for (const dev of u.assignedDevices) {
      await setDoc(doc(db, "Users", u.id, "devices", dev.id), dev, { merge: true });
      await setDoc(doc(db, "users", u.id, "devices", dev.id), dev, { merge: true });
    }
  }

  // Sync rooms to 'office_rooms'
  for (const r of rooms) {
    console.log(`Writing room ${r.name} (${r.id})...`);
    await setDoc(doc(db, "office_rooms", r.id), r, { merge: true });
  }

  console.log("Firebase sync completed successfully!");
  process.exit(0);
}

syncAll().catch((err) => {
  console.error("Sync error:", err);
  process.exit(1);
});
