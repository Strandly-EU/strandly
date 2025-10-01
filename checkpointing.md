# Gemini CLI Checkpointing

This document describes how to configure checkpointing for the Gemini CLI.

## Enabling Checkpointing

Checkpointing is disabled by default. To enable checkpointing, set the `general.checkpointing.enabled` setting to `true` in your `settings.json` file.

### Example

```json
{
  "general": {
    "checkpointing": {
      "enabled": true
    }
  }
}
```

When checkpointing is enabled, the Gemini CLI will periodically save the state of your session to a file. If the CLI crashes or is closed unexpectedly, you can recover your session from the last checkpoint.
