import type { GitHubStatus, LinkedInStatus } from "@/lib/types";
import { getPublishedPortfolio } from "@/lib/portfolio";

interface GitHubEvent {
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  payload?: {
    commits?: Array<{ sha?: string; message?: string }>;
  };
}

interface GitHubCommitItem {
  sha?: string;
  html_url?: string;
  commit?: {
    message?: string;
    author?: { date?: string };
    committer?: { date?: string };
  };
}

export async function fetchGitHubActivity(): Promise<GitHubStatus> {
  const fetchedAt = new Date().toISOString();
  const portfolio = await getPublishedPortfolio().catch(() => null);
  const username = (
    process.env.GITHUB_USERNAME ||
    portfolio?.profile?.github_username ||
    ""
  ).trim();
  const token = (process.env.GITHUB_TOKEN || "").trim();
  const defaultRepo = (process.env.GITHUB_DEFAULT_REPO || "").trim();

  if (!username) {
    return {
      configured: false,
      authenticated: Boolean(token),
      username: null,
      lastActivityAt: null,
      lastActivityType: null,
      lastRepo: null,
      lastMessage: null,
      lastCommitUrl: null,
      profileUrl: null,
      error: "Set GITHUB_USERNAME in environment variables or publish it in Admin -> Profile.",
      fetchedAt,
    };
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ece-portfolio-app/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    if (defaultRepo) {
      const repoPath = defaultRepo.includes("/")
        ? defaultRepo
        : `${username}/${defaultRepo}`;
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(repoPath.split("/")[0] || "")}/${encodeURIComponent(repoPath.split("/")[1] || "")}/commits?per_page=1`,
        { headers, next: { revalidate: 300 } },
      );

      if (!res.ok) {
        return {
          configured: true,
          authenticated: Boolean(token),
          username,
          lastActivityAt: null,
          lastActivityType: null,
          lastRepo: repoPath,
          lastMessage: null,
          lastCommitUrl: null,
          profileUrl: `https://github.com/${encodeURIComponent(username)}`,
          error: `GitHub API responded with HTTP ${res.status}`,
          fetchedAt,
        };
      }

      const commits = (await res.json()) as GitHubCommitItem[];
      const latest = commits[0];
      return {
        configured: true,
        authenticated: Boolean(token),
        username,
        lastActivityAt:
          latest?.commit?.committer?.date || latest?.commit?.author?.date || null,
        lastActivityType: "Commit",
        lastRepo: repoPath,
        lastMessage: latest?.commit?.message?.split("\n")[0]?.slice(0, 100) || null,
        lastCommitUrl: latest?.html_url || null,
        profileUrl: `https://github.com/${encodeURIComponent(username)}`,
        error: null,
        fetchedAt,
      };
    }

    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=10`,
      { headers, next: { revalidate: 300 } },
    );

    if (!res.ok) {
      return {
        configured: true,
        authenticated: Boolean(token),
        username,
        lastActivityAt: null,
        lastActivityType: null,
        lastRepo: null,
        lastMessage: null,
        lastCommitUrl: null,
        profileUrl: `https://github.com/${encodeURIComponent(username)}`,
        error: `GitHub API responded with HTTP ${res.status}`,
        fetchedAt,
      };
    }

    const events = (await res.json()) as GitHubEvent[];
    const pushEvent = events.find((e) => e.type === "PushEvent");
    const chosen = pushEvent || events[0];

    const lastCommit = pushEvent?.payload?.commits?.[pushEvent.payload.commits.length - 1];
    const repoName = chosen?.repo?.name || null;

    return {
      configured: true,
      authenticated: Boolean(token),
      username,
      lastActivityAt: chosen?.created_at || null,
      lastActivityType: chosen?.type
        ? chosen.type.replace(/Event$/, "")
        : null,
      lastRepo: repoName,
      lastMessage: lastCommit?.message?.split("\n")[0]?.slice(0, 100) || null,
      lastCommitUrl:
        repoName && lastCommit?.sha
          ? `https://github.com/${repoName}/commit/${lastCommit.sha}`
          : repoName
            ? `https://github.com/${repoName}`
            : null,
      profileUrl: `https://github.com/${encodeURIComponent(username)}`,
      error: null,
      fetchedAt,
    };
  } catch (err) {
    return {
      configured: true,
      authenticated: Boolean(token),
      username,
      lastActivityAt: null,
      lastActivityType: null,
      lastRepo: null,
      lastMessage: null,
      lastCommitUrl: null,
      profileUrl: `https://github.com/${encodeURIComponent(username)}`,
      error: err instanceof Error ? err.message : "Unable to reach GitHub API",
      fetchedAt,
    };
  }
}

export async function fetchLinkedInStatus(): Promise<LinkedInStatus> {
  const fetchedAt = new Date().toISOString();
  const portfolio = await getPublishedPortfolio().catch(() => null);
  const accessToken = (process.env.LINKEDIN_ACCESS_TOKEN || "").trim();
  const profileUrl =
    (
      process.env.LINKEDIN_PROFILE_URL ||
      portfolio?.profile?.linkedin_url ||
      ""
    ).trim() || null;

  const fallbackHeadline = portfolio?.profile?.linkedin_headline || null;
  const fallbackStatus = portfolio?.profile?.linkedin_status || null;
  const fallbackName = portfolio?.profile?.full_name || null;

  if (accessToken) {
    try {
      const res = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        next: { revalidate: 600 },
      });

      if (res.ok) {
        const data = (await res.json()) as {
          name?: string;
          given_name?: string;
          family_name?: string;
        };
        return {
          configured: true,
          apiConnected: true,
          profileUrl,
          displayName:
            data.name ||
            [data.given_name, data.family_name].filter(Boolean).join(" ") ||
            fallbackName,
          headline: fallbackHeadline,
          statusText: fallbackStatus || "Connected via LinkedIn OAuth",
          source: "linkedin_api",
          error: null,
          fetchedAt,
        };
      }

      return {
        configured: Boolean(profileUrl || fallbackStatus),
        apiConnected: false,
        profileUrl,
        displayName: fallbackName,
        headline: fallbackHeadline,
        statusText: fallbackStatus,
        source: profileUrl || fallbackStatus ? "published_profile" : "not_configured",
        error: `LinkedIn API returned HTTP ${res.status}`,
        fetchedAt,
      };
    } catch (err) {
      return {
        configured: Boolean(profileUrl || fallbackStatus),
        apiConnected: false,
        profileUrl,
        displayName: fallbackName,
        headline: fallbackHeadline,
        statusText: fallbackStatus,
        source: profileUrl || fallbackStatus ? "published_profile" : "not_configured",
        error: err instanceof Error ? err.message : "Unable to reach LinkedIn API",
        fetchedAt,
      };
    }
  }

  if (profileUrl || fallbackStatus) {
    return {
      configured: true,
      apiConnected: false,
      profileUrl,
      displayName: fallbackName,
      headline: fallbackHeadline,
      statusText: fallbackStatus,
      source: "published_profile",
      error: null,
      fetchedAt,
    };
  }

  return {
    configured: false,
    apiConnected: false,
    profileUrl: null,
    displayName: null,
    headline: null,
    statusText: null,
    source: "not_configured",
    error: "Add LINKEDIN_ACCESS_TOKEN or LINKEDIN_PROFILE_URL in .env / Admin Profile.",
    fetchedAt,
  };
}

export async function sendContactViaSendGrid(payload: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<{ sent: boolean; status: string }> {
  const apiKey = (process.env.SENDGRID_API_KEY || "").trim();
  const fromEmail = (process.env.SENDGRID_FROM_EMAIL || "").trim();
  const toEmail = (process.env.SENDGRID_TO_EMAIL || "").trim();

  if (!apiKey || !fromEmail || !toEmail) {
    return {
      sent: false,
      status: "stored_only (SendGrid env vars not configured)",
    };
  }

  try {
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: toEmail }] }],
        from: { email: fromEmail, name: "ECE Portfolio Contact" },
        reply_to: { email: payload.senderEmail, name: payload.senderName },
        subject: `[Portfolio Inquiry] ${payload.subject}`,
        content: [
          {
            type: "text/plain",
            value: `From: ${payload.senderName} <${payload.senderEmail}>\nSubject: ${payload.subject}\n\n${payload.message}`,
          },
        ],
      }),
    });

    if (res.ok) {
      return { sent: true, status: "sent_via_sendgrid" };
    }

    return {
      sent: false,
      status: `sendgrid_error_http_${res.status}`,
    };
  } catch (err) {
    console.error("SendGrid dispatch failed:", err);
    return { sent: false, status: "sendgrid_network_error" };
  }
}

export function getIntegrationEnvStatus() {
  return {
    github: {
      usernameSet: Boolean(process.env.GITHUB_USERNAME?.trim()),
      tokenSet: Boolean(process.env.GITHUB_TOKEN?.trim()),
      defaultRepoSet: Boolean(process.env.GITHUB_DEFAULT_REPO?.trim()),
    },
    linkedin: {
      profileUrlSet: Boolean(process.env.LINKEDIN_PROFILE_URL?.trim()),
      accessTokenSet: Boolean(process.env.LINKEDIN_ACCESS_TOKEN?.trim()),
    },
    sendgrid: {
      apiKeySet: Boolean(process.env.SENDGRID_API_KEY?.trim()),
      fromEmailSet: Boolean(process.env.SENDGRID_FROM_EMAIL?.trim()),
      toEmailSet: Boolean(process.env.SENDGRID_TO_EMAIL?.trim()),
    },
    ocrLlm: {
      apiUrlSet: Boolean(process.env.OCR_LLM_API_URL?.trim()),
      apiKeySet: Boolean(process.env.OCR_LLM_API_KEY?.trim()),
      model: process.env.OCR_LLM_MODEL?.trim() || "gpt-4o-mini",
    },
    security: {
      sessionSecretSet: Boolean(process.env.SESSION_SECRET?.trim()),
      cookieSecure: process.env.COOKIE_SECURE === "true",
      databaseSsl: process.env.DATABASE_SSL === "true",
    },
  };
}
