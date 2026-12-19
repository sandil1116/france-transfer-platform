
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";
import styles from "../admin.module.css";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Unable to sign in.",
        );
      }

      setPassword("");

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.loginShell}>
      <div className={styles.loginCard}>
        <div className={styles.loginTop}>
          <a
            href="/"
            className={styles.brand}
            aria-label="VsTransfer homepage"
          >
            Vs<span>transfer</span>
          </a>

          <span className={styles.staffLabel}>
            STAFF PORTAL
          </span>
        </div>

        <div className={styles.loginHeading}>
          <div className={styles.lockSymbol}>
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="10"
                width="14"
                height="11"
                rx="2"
              />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              <path d="M12 14v3" />
            </svg>
          </div>

          <p className={styles.eyebrow}>
            VSTRANSFER ADMINISTRATION
          </p>

          <h1>Welcome Back</h1>

          <p>
            Sign in to manage reservations
            and customer requests.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className={styles.loginForm}
        >
          <label>
            Work Email
            <input
              type="email"
              autoComplete="username"
              placeholder="admin@company.com"
              required
              maxLength={254}
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />
          </label>

          {error && (
            <p
              className={styles.error}
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : "Sign In to Dashboard →"}
          </button>
        </form>

        <div className={styles.loginFooter}>
          <p>
            For authorized VsTransfer personnel only.
          </p>

          <a href="/">
            ← Back to Website
          </a>
        </div>
      </div>
    </main>
  );
}