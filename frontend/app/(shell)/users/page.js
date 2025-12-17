"use client";
import { useProxy } from "../../contexts/ProxyContext";
import NewTabButton from "../../components/NewTabButton";

const DUMMY_USERS = Array.from({ length: 10 }).map((_, idx) => {
  const id = idx + 1;
  return {
    id,
    email: `user${id}@example.com`,
    first_name: `User${id}`,
    last_name: "Demo",
    role: id % 3 === 0 ? "agent" : id % 2 === 0 ? "driver" : "admin"
  };
});

export default function UsersPage() {
  const { proxyState } = useProxy();

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Users</h2>
      <p style={{ color: "#666" }}>
        Dummy list of 10 users. Click a user to open details in a new tab (same layout).
      </p>

      <div style={{ border: "1px solid #eee", borderRadius: 8, overflow: "hidden" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "80px 1fr 140px",
            padding: "10px 12px",
            background: "#fafafa",
            fontWeight: 600,
            borderBottom: "1px solid #eee"
          }}
        >
          <div>ID</div>
          <div>Email</div>
          <div>Role</div>
        </div>

        {DUMMY_USERS.map((u) => (
          <NewTabButton
            key={u.id}
            href={`/users/${u.id}`}
            style={{
              display: "grid",
              gridTemplateColumns: "80px 1fr 140px",
              padding: "10px 12px",
              textAlign: "left",
              background: "white",
              border: "none",
              cursor: "pointer",
              borderBottom: "1px solid #f1f1f1"
            }}
            title={proxyState ? "Open in new tab (proxy-aware)" : "Open in new tab"}
          >
            <div>{u.id}</div>
            <div>{u.email}</div>
            <div>{u.role}</div>
          </NewTabButton>
        ))}
      </div>
    </div>
  );
}


