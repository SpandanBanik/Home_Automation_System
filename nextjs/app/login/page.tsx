"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const res = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });

    if (res?.error) {
      setError("Invalid username or password");
      return;
    }

    // Role-based redirect handled by each page's own guard;
    // send everyone to /dashboard, admin gets bounced to /admin there.
    router.push("/dashboard");
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", marginTop: 80 }}>
      <form onSubmit={handleSubmit} style={{ width: 300 }}>
        <h1 style={{ fontSize: 20, marginBottom: 20 }}>Home Automation Login</h1>
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />
        {error && <p style={{ color: "#ef4444", fontSize: 13 }}>{error}</p>}
        <button type="submit" style={buttonStyle}>
          Log in
        </button>
      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "10px 12px",
  marginBottom: 12,
  border: "1px solid #d1d5db",
  borderRadius: 8,
  fontSize: 14,
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  border: "none",
  borderRadius: 8,
  background: "#111827",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};
