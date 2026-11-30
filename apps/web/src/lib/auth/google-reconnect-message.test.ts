import { describe, expect, test } from "vitest";

import {
  formatGoogleReconnectReason,
  parseGoogleReconnectAccount,
} from "./google-reconnect-message";

describe("formatGoogleReconnectReason", () => {
  test("default when message is missing", () => {
    expect(formatGoogleReconnectReason(null)).toBe(
      "We need Google access to read statement emails from Gmail.",
    );
  });

  test("not connected", () => {
    expect(
      formatGoogleReconnectReason(
        "Gmail is not connected. Connect a Google account in Settings.",
      ),
    ).toBe("Connect Google so we can fetch statement emails from Gmail.");
  });

  test("expired token with account label", () => {
    expect(
      formatGoogleReconnectReason(
        "Jane Doe (jane@gmail.com): Google OAuth failed: invalid_grant (refresh token expired, revoked, or not valid for this OAuth client).",
      ),
    ).toBe(
      "Access expired or was revoked. Reconnect so we can keep reading statement emails.",
    );
  });

  test("missing gmail scope", () => {
    expect(
      formatGoogleReconnectReason(
        "Gmail token is missing gmail.readonly scope. Reconnect the affected Google account in Settings.",
      ),
    ).toBe("Gmail permission is missing. Reconnect and allow Gmail access.");
  });

  test("needs to be reconnected", () => {
    expect(
      formatGoogleReconnectReason(
        "work@company.com: Google account needs to be reconnected.",
      ),
    ).toBe(
      "Access expired or was revoked. Reconnect so we can keep reading statement emails.",
    );
  });
});

describe("parseGoogleReconnectAccount", () => {
  test("extracts email from labeled message", () => {
    expect(
      parseGoogleReconnectAccount(
        "Jane Doe (jane@gmail.com): Google account needs to be reconnected.",
      ),
    ).toEqual({
      label: "Jane Doe (jane@gmail.com)",
      email: "jane@gmail.com",
    });
  });

  test("extracts bare email label", () => {
    expect(
      parseGoogleReconnectAccount(
        "work@company.com: Google OAuth failed: invalid_grant",
      ),
    ).toEqual({
      label: "work@company.com",
      email: "work@company.com",
    });
  });

  test("returns nulls when no account in message", () => {
    expect(
      parseGoogleReconnectAccount(
        "Gmail is not connected. Connect a Google account in Settings.",
      ),
    ).toEqual({ label: null, email: null });
  });
});
