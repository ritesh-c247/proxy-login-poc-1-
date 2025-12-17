"use client";
import { useParams } from "next/navigation";

function getDummyUser(id) {
  const n = Number(id);
  return {
    id: n,
    email: `user${n}@example.com`,
    first_name: `User${n}`,
    last_name: "Demo",
    role: n % 3 === 0 ? "agent" : n % 2 === 0 ? "driver" : "admin",
    user_has_role: { [n % 3 === 0 ? "agent" : n % 2 === 0 ? "driver" : "admin"]: true },
    permissions: ["organization:read", "profile:read"]
  };
}

export default function UserDetailsPage() {
  const params = useParams();
  const id = params?.id;
  const user = getDummyUser(id);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>User Details</h2>
      <p style={{ color: "#666" }}>
        This page opens in a new tab but uses the same shared layout. Sidebar “Users” stays active.
      </p>

      <div style={{ background: "#f6f8fa", padding: 12, borderRadius: 8 }}>
        <pre style={{ margin: 0, overflow: "auto" }}>{JSON.stringify(user, null, 2)}</pre>
      </div>
    </div>
  );
}


