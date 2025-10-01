# Gemini CLI Enterprise Configuration

This document provides guidance for system administrators on how to deploy and manage the Gemini CLI in a corporate environment.

## Restricting Tool Access

Enterprises can restrict the set of available tools to a predefined allowlist. This is useful for security and compliance purposes.

To restrict tool access, use the `tools.core` setting in the system settings file (`/etc/gemini-cli/settings.json` on Linux, `C:\ProgramData\gemini-cli\settings.json` on Windows, or `/Library/Application Support/GeminiCli/settings.json` on macOS).

### Example

To allow only the `read_file` and `write_file` tools, use the following configuration:

```json
{
  "tools": {
    "core": [
      "read_file",
      "write_file"
    ]
  }
}
```

## Enforcing Authentication

Enterprises can enforce a specific authentication type for all users. This is useful for ensuring that all users are authenticating with the company's preferred identity provider.

To enforce an authentication type, use the `security.auth.enforcedType` setting in the system settings file.

### Example

To enforce Google single sign-on (SSO), use the following configuration:

```json
{
  "security": {
    "auth": {
      "enforcedType": "google_sso"
    }
  }
}
```
