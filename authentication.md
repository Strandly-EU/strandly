# Gemini CLI Authentication

This document describes the available authentication methods for the Gemini CLI.

## API Key

The simplest way to authenticate with the Gemini API is to use an API key. You can set your API key using the `GEMINI_API_KEY` environment variable.

### Example

```bash
export GEMINI_API_KEY="YOUR_API_KEY"
```

## Google Cloud

If you are using the Gemini CLI with Google Cloud, you can authenticate using your Google Cloud credentials.

### Vertex AI

To use Vertex AI, you need to set the `GOOGLE_CLOUD_PROJECT` and `GOOGLE_APPLICATION_CREDENTIALS` environment variables.

#### Example

```bash
export GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/credentials.json"
```

### Express Mode

To use Vertex AI in express mode, you need to set the `GOOGLE_API_KEY` environment variable.

#### Example

```bash
export GOOGLE_API_KEY="YOUR_GOOGLE_API_KEY"
```

## Single Sign-On (SSO)

The Gemini CLI also supports single sign-on (SSO) with Google. To use SSO, you need to set the `security.auth.selectedType` setting to `google_sso` in your `settings.json` file.

### Example

```json
{
  "security": {
    "auth": {
      "selectedType": "google_sso"
    }
  }
}
```
