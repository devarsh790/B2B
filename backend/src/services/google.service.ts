import passport from "passport";
import { Request } from "express";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from "../config/app.config";
import GoogleIntegrationModel, {
  GoogleIntegrationDocument,
} from "../models/google-integration.model";
import GoogleAccountModel from "../models/google-account.model";
import { decryptText, encryptText, maskSecret } from "../utils/crypto";
import { BadRequestException, NotFoundException } from "../utils/appError";
import { ProviderEnum } from "../enums/account-provider.enum";
import { loginOrCreateAccountService } from "./auth.service";
import { logActivity } from "./activity-log.service";

export const GOOGLE_CALENDAR_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events",
];

export const getOrInitGoogleSettings =
  async (): Promise<GoogleIntegrationDocument> => {
    let settings = await GoogleIntegrationModel.findOne();
    if (!settings) {
      const hasEnvCreds = Boolean(
        config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
      );
      settings = await GoogleIntegrationModel.create({
        clientId: config.GOOGLE_CLIENT_ID || "",
        clientSecretEncrypted: config.GOOGLE_CLIENT_SECRET
          ? encryptText(config.GOOGLE_CLIENT_SECRET)
          : "",
        projectId: "",
        redirectUri:
          config.GOOGLE_CALLBACK_URL ||
          "http://localhost:8000/api/auth/google/callback",
        isEnabled: hasEnvCreds,
        status: hasEnvCreds ? "CONNECTED" : "DISABLED",
      });
    }
    return settings;
  };

export const syncPassportGoogleStrategy = async (): Promise<boolean> => {
  const settings = await getOrInitGoogleSettings();

  try {
    (passport as any).unuse("google");
  } catch {
    // Strategy may not be registered yet
  }

  if (
    !settings.isEnabled ||
    !settings.clientId ||
    !settings.clientSecretEncrypted
  ) {
    return false;
  }

  const clientSecret = decryptText(settings.clientSecretEncrypted);
  if (!clientSecret) return false;

  passport.use(
    "google",
    new GoogleStrategy(
      {
        clientID: settings.clientId,
        clientSecret,
        callbackURL:
          settings.redirectUri ||
          "http://localhost:8000/api/auth/google/callback",
        scope: ["profile", "email"],
        passReqToCallback: true,
      },
      async (_req: Request, _accessToken, _refreshToken, profile, done) => {
        try {
          const { email, sub: googleId, picture } = profile._json;
          if (!googleId) {
            throw new NotFoundException("Google ID (sub) is missing");
          }

          const { user } = await loginOrCreateAccountService({
            provider: ProviderEnum.GOOGLE,
            displayName: profile.displayName,
            providerId: googleId,
            picture: picture,
            email: email,
          });
          done(null, user);
        } catch (error) {
          done(error, false);
        }
      }
    )
  );

  return true;
};

export const getGoogleIntegrationPublicStatus = async () => {
  const settings = await getOrInitGoogleSettings();
  const isConfigured = Boolean(
    settings.clientId && settings.clientSecretEncrypted
  );
  return {
    isEnabled: settings.isEnabled && isConfigured,
    status: settings.isEnabled ? settings.status : "DISABLED",
  };
};

export const getGoogleIntegrationAdminView = async () => {
  const settings = await getOrInitGoogleSettings();
  let masked = "";
  if (settings.clientSecretEncrypted) {
    try {
      masked = maskSecret(decryptText(settings.clientSecretEncrypted));
    } catch {
      masked = "••••••••";
    }
  }
  return {
    clientId: settings.clientId,
    hasClientSecret: Boolean(settings.clientSecretEncrypted),
    clientSecretMasked: masked,
    projectId: settings.projectId,
    redirectUri: settings.redirectUri,
    isEnabled: settings.isEnabled,
    status: settings.status,
    lastTestedAt: settings.lastTestedAt,
    lastTestMessage: settings.lastTestMessage,
    updatedAt: settings.updatedAt,
  };
};

export const updateGoogleIntegrationSettings = async (
  actorId: string,
  actorEmail: string,
  payload: {
    clientId: string;
    clientSecret?: string;
    projectId?: string;
    redirectUri: string;
  }
) => {
  const settings = await getOrInitGoogleSettings();
  const credentialsChanged =
    settings.clientId !== payload.clientId.trim() ||
    Boolean(payload.clientSecret && payload.clientSecret.trim());

  settings.clientId = payload.clientId.trim();
  if (payload.clientSecret && payload.clientSecret.trim()) {
    settings.clientSecretEncrypted = encryptText(payload.clientSecret.trim());
  }
  if (payload.projectId !== undefined) {
    settings.projectId = payload.projectId.trim();
  }
  settings.redirectUri = payload.redirectUri.trim();
  settings.updatedBy = actorId as any;

  if (!settings.clientId || !settings.clientSecretEncrypted) {
    settings.isEnabled = false;
    settings.status = "DISCONNECTED";
  } else if (settings.isEnabled) {
    settings.status = "CONNECTED";
  } else {
    settings.status = "DISABLED";
  }

  await settings.save();

  if (credentialsChanged) {
    await GoogleAccountModel.updateMany(
      { status: { $ne: "DISCONNECTED" } },
      {
        status: "REVOKED",
        accessTokenEncrypted: "",
        refreshTokenEncrypted: "",
      }
    );
  }

  await syncPassportGoogleStrategy();

  await logActivity({
    action: "GOOGLE_CREDENTIALS_UPDATED",
    actorId,
    actorEmail,
    targetType: "GOOGLE_INTEGRATION",
    targetId: String(settings._id),
    description: credentialsChanged
      ? "Updated Google OAuth credentials and invalidated existing Google account connections."
      : "Updated Google OAuth configuration metadata.",
  });

  return getGoogleIntegrationAdminView();
};

export const toggleGoogleIntegration = async (
  actorId: string,
  actorEmail: string,
  isEnabled: boolean
) => {
  const settings = await getOrInitGoogleSettings();

  if (isEnabled) {
    if (!settings.clientId || !settings.clientSecretEncrypted) {
      throw new BadRequestException(
        "Google Client ID and Client Secret are required before enabling Google OAuth."
      );
    }
    if (!settings.redirectUri || !settings.redirectUri.startsWith("http")) {
      throw new BadRequestException(
        "A valid OAuth Redirect URI is required before enabling Google OAuth."
      );
    }
    settings.isEnabled = true;
    settings.status = "CONNECTED";
  } else {
    settings.isEnabled = false;
    settings.status = "DISABLED";
  }

  settings.updatedBy = actorId as any;
  await settings.save();
  await syncPassportGoogleStrategy();

  await logActivity({
    action: isEnabled ? "GOOGLE_OAUTH_ENABLED" : "GOOGLE_OAUTH_DISABLED",
    actorId,
    actorEmail,
    targetType: "GOOGLE_INTEGRATION",
    targetId: String(settings._id),
    description: isEnabled
      ? "Enabled Google OAuth & Calendar integration."
      : "Disabled Google OAuth & Calendar integration (switched to internal mode).",
  });

  return getGoogleIntegrationAdminView();
};

export const testGoogleIntegrationConfig = async () => {
  const settings = await getOrInitGoogleSettings();
  const now = new Date();

  if (!settings.clientId || !settings.clientSecretEncrypted) {
    settings.status = settings.isEnabled ? "ERROR" : "DISABLED";
    settings.lastTestedAt = now;
    settings.lastTestMessage =
      "Missing Google Client ID or Client Secret.";
    await settings.save();
    return {
      success: false,
      message: settings.lastTestMessage,
      settings: await getGoogleIntegrationAdminView(),
    };
  }

  if (!settings.clientId.includes(".apps.googleusercontent.com")) {
    settings.status = "ERROR";
    settings.lastTestedAt = now;
    settings.lastTestMessage =
      "Client ID format looks invalid (expected *.apps.googleusercontent.com).";
    await settings.save();
    return {
      success: false,
      message: settings.lastTestMessage,
      settings: await getGoogleIntegrationAdminView(),
    };
  }

  try {
    const resp = await fetch(
      "https://accounts.google.com/.well-known/openid-configuration"
    );
    if (!resp.ok) {
      throw new Error(`Discovery endpoint returned ${resp.status}`);
    }
    settings.status = settings.isEnabled ? "CONNECTED" : "DISABLED";
    settings.lastTestedAt = now;
    settings.lastTestMessage =
      "Google OAuth discovery reachable and credentials format validated.";
    await settings.save();

    return {
      success: true,
      message: settings.lastTestMessage,
      settings: await getGoogleIntegrationAdminView(),
    };
  } catch (error: any) {
    settings.status = "ERROR";
    settings.lastTestedAt = now;
    settings.lastTestMessage =
      error?.message || "Failed to reach Google OAuth endpoints.";
    await settings.save();

    return {
      success: false,
      message: settings.lastTestMessage,
      settings: await getGoogleIntegrationAdminView(),
    };
  }
};

const getGoogleConnectRedirectUri = () => {
  return `${config.FRONTEND_ORIGIN.replace(/\/$/, "") === "http://localhost:3000" ? "http://localhost:8000" : "http://localhost:8000"}/api/google/connect/callback`;
};

export const buildGoogleAccountConnectUrl = async (state: string) => {
  const settings = await getOrInitGoogleSettings();
  if (!settings.isEnabled || !settings.clientId || !settings.clientSecretEncrypted) {
    throw new BadRequestException(
      "Google integration is currently disabled by administrator."
    );
  }

  const redirectUri = `${new URL(settings.redirectUri).origin}/api/google/connect/callback`;
  const params = new URLSearchParams({
    client_id: settings.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_CALENDAR_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

export const exchangeGoogleAccountCode = async (
  userId: string,
  code: string
) => {
  const settings = await getOrInitGoogleSettings();
  if (!settings.isEnabled || !settings.clientId || !settings.clientSecretEncrypted) {
    throw new BadRequestException("Google integration is disabled.");
  }

  const clientSecret = decryptText(settings.clientSecretEncrypted);
  const redirectUri = `${new URL(settings.redirectUri).origin}/api/google/connect/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: settings.clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const tokenData: any = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new BadRequestException(
      tokenData.error_description || "Failed to exchange Google OAuth code"
    );
  }

  const userInfoRes = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    }
  );
  const userInfo: any = await userInfoRes.json();

  const expiresAt = tokenData.expires_in
    ? new Date(Date.now() + Number(tokenData.expires_in) * 1000)
    : null;

  const existing = await GoogleAccountModel.findOne({ userId });
  const refreshEncrypted = tokenData.refresh_token
    ? encryptText(tokenData.refresh_token)
    : existing?.refreshTokenEncrypted || "";

  const account = await GoogleAccountModel.findOneAndUpdate(
    { userId },
    {
      userId,
      googleEmail: userInfo.email || "",
      googleId: userInfo.sub || "",
      accessTokenEncrypted: encryptText(tokenData.access_token),
      refreshTokenEncrypted: refreshEncrypted,
      tokenExpiresAt: expiresAt,
      scopes: tokenData.scope
        ? String(tokenData.scope).split(" ")
        : GOOGLE_CALENDAR_SCOPES,
      status: "CONNECTED",
      lastSyncedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  return {
    googleEmail: account.googleEmail,
    status: account.status,
    scopes: account.scopes,
    tokenExpiresAt: account.tokenExpiresAt,
  };
};

export const getGoogleAccountStatus = async (userId: string) => {
  const integration = await getGoogleIntegrationPublicStatus();
  const account = await GoogleAccountModel.findOne({ userId }).select(
    "googleEmail status scopes tokenExpiresAt lastSyncedAt updatedAt"
  );

  return {
    integrationEnabled: integration.isEnabled,
    connected: Boolean(account && account.status === "CONNECTED"),
    account: account
      ? {
          googleEmail: account.googleEmail,
          status: account.status,
          scopes: account.scopes,
          tokenExpiresAt: account.tokenExpiresAt,
          lastSyncedAt: account.lastSyncedAt,
        }
      : null,
  };
};

export const disconnectGoogleAccount = async (userId: string) => {
  const account = await GoogleAccountModel.findOne({ userId });
  if (!account) {
    return { disconnected: true };
  }

  if (account.accessTokenEncrypted) {
    try {
      const token = decryptText(account.accessTokenEncrypted);
      await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`,
        { method: "POST" }
      );
    } catch {
      // Ignore revoke network errors
    }
  }

  account.status = "DISCONNECTED";
  account.accessTokenEncrypted = "";
  account.refreshTokenEncrypted = "";
  account.tokenExpiresAt = null;
  await account.save();

  return { disconnected: true };
};

export const getValidGoogleAccessToken = async (
  userId: string
): Promise<string | null> => {
  const settings = await getOrInitGoogleSettings();
  if (!settings.isEnabled || !settings.clientId || !settings.clientSecretEncrypted) {
    return null;
  }

  const account = await GoogleAccountModel.findOne({ userId });
  if (!account || account.status !== "CONNECTED" || !account.accessTokenEncrypted) {
    return null;
  }

  const isExpired =
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - Date.now() < 60 * 1000;

  if (!isExpired) {
    return decryptText(account.accessTokenEncrypted);
  }

  if (!account.refreshTokenEncrypted) {
    account.status = "EXPIRED";
    await account.save();
    return null;
  }

  try {
    const clientSecret = decryptText(settings.clientSecretEncrypted);
    const refreshToken = decryptText(account.refreshTokenEncrypted);

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: settings.clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const data: any = await res.json();
    if (!res.ok || !data.access_token) {
      account.status = data.error === "invalid_grant" ? "REVOKED" : "EXPIRED";
      await account.save();
      return null;
    }

    account.accessTokenEncrypted = encryptText(data.access_token);
    account.tokenExpiresAt = data.expires_in
      ? new Date(Date.now() + Number(data.expires_in) * 1000)
      : null;
    account.status = "CONNECTED";
    await account.save();

    return data.access_token;
  } catch {
    account.status = "EXPIRED";
    await account.save();
    return null;
  }
};

export const createGoogleCalendarEvent = async (
  userId: string,
  meeting: {
    title: string;
    description: string;
    date: string;
    startTime: string;
    endTime: string;
    timezone: string;
    attendeeEmails: string[];
  }
) => {
  const accessToken = await getValidGoogleAccessToken(userId);
  if (!accessToken) {
    return {
      synced: false,
      googleEventId: null,
      meetingLink: null,
      error: "No active Google account connection for organizer.",
    };
  }

  const startDateTime = `${meeting.date}T${meeting.startTime}:00`;
  const endDateTime = `${meeting.date}T${meeting.endTime}:00`;

  try {
    const res = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: meeting.title,
          description: meeting.description,
          start: {
            dateTime: startDateTime,
            timeZone: meeting.timezone || "UTC",
          },
          end: {
            dateTime: endDateTime,
            timeZone: meeting.timezone || "UTC",
          },
          attendees: meeting.attendeeEmails.map((email) => ({ email })),
          conferenceData: {
            createRequest: {
              requestId: `teamsync-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          },
        }),
      }
    );

    const data: any = await res.json();
    if (!res.ok) {
      return {
        synced: false,
        googleEventId: null,
        meetingLink: null,
        error: data?.error?.message || "Google Calendar API error",
      };
    }

    return {
      synced: true,
      googleEventId: data.id || null,
      meetingLink: data.hangoutLink || data.htmlLink || null,
      error: null,
    };
  } catch (error: any) {
    return {
      synced: false,
      googleEventId: null,
      meetingLink: null,
      error: error?.message || "Failed to reach Google Calendar API",
    };
  }
};

export const updateGoogleCalendarEvent = async (
  userId: string,
  googleEventId: string,
  meeting: {
    title: string;
    description: string;
    date: string;
    startTime: string;
    endTime: string;
    timezone: string;
    attendeeEmails: string[];
  }
) => {
  const accessToken = await getValidGoogleAccessToken(userId);
  if (!accessToken) return { synced: false, error: "Google token unavailable" };

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(googleEventId)}?sendUpdates=all`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: meeting.title,
          description: meeting.description,
          start: {
            dateTime: `${meeting.date}T${meeting.startTime}:00`,
            timeZone: meeting.timezone || "UTC",
          },
          end: {
            dateTime: `${meeting.date}T${meeting.endTime}:00`,
            timeZone: meeting.timezone || "UTC",
          },
          attendees: meeting.attendeeEmails.map((email) => ({ email })),
        }),
      }
    );

    if (!res.ok) {
      const data: any = await res.json();
      return {
        synced: false,
        error: data?.error?.message || "Failed to update Google Calendar event",
      };
    }
    return { synced: true, error: null };
  } catch (error: any) {
    return { synced: false, error: error?.message || "Calendar update failed" };
  }
};

export const cancelGoogleCalendarEvent = async (
  userId: string,
  googleEventId: string
) => {
  const accessToken = await getValidGoogleAccessToken(userId);
  if (!accessToken) return { synced: false, error: "Google token unavailable" };

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(googleEventId)}?sendUpdates=all`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok && res.status !== 404 && res.status !== 410) {
      return { synced: false, error: "Failed to cancel Google Calendar event" };
    }
    return { synced: true, error: null };
  } catch (error: any) {
    return { synced: false, error: error?.message || "Calendar cancel failed" };
  }
};
