"use client";
import NewTabButton from "../../components/NewTabButton";

const DUMMY_POLICIES = Array.from({ length: 5 }).map((_, idx) => {
  const id = 1000 + idx;
  return {
    policyId: id,
    tabOrPolicyType: idx % 2 === 0 ? "carrier" : "policy",
    title: `Policy #${id}`
  };
});

export default function PolicyPage() {
  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Policy</h2>
      <p style={{ color: "#666" }}>
        Dummy policy list. Any “Open in new tab” action uses <code>openWithProxy()</code>,
        so it will inherit proxy mode automatically (admin tab stays admin, proxy tab stays proxy).
      </p>

      <div style={{ display: "grid", gap: 12, maxWidth: 900 }}>
        {DUMMY_POLICIES.map((p) => (
          <div
            key={p.policyId}
            style={{
              border: "1px solid #eee",
              borderRadius: 10,
              padding: 14,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <div>
              <div style={{ fontWeight: 700 }}>{p.title}</div>
              <div style={{ fontSize: 12, color: "#666" }}>
                tabOrPolicyType=<strong>{p.tabOrPolicyType}</strong> · policyId=<strong>{p.policyId}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <NewTabButton
                href={`/${p.tabOrPolicyType}/${p.policyId}/certificates`}
                style={{ padding: "8px 10px" }}
              >
                Open Certificates (new tab)
              </NewTabButton>

              <NewTabButton
                href={`/${p.tabOrPolicyType}/${p.policyId}/certificates/preview`}
                style={{ padding: "8px 10px" }}
              >
                Open Certificates Preview (new tab)
              </NewTabButton>

              <NewTabButton
                href={`/${p.tabOrPolicyType}/${p.policyId}/trucks`}
                style={{ padding: "8px 10px" }}
              >
                Open Trucks (new tab)
              </NewTabButton>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 16, fontSize: 13, color: "#666" }}>
        Note: these routes are just examples to prove the tab handoff works. If a route doesn’t exist yet,
        Next.js will show 404 — but the important part is the new tab still inherits proxy mode.
      </div>
    </div>
  );
}


