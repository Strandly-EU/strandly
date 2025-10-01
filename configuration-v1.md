# Gemini CLI v1 Configuration

This document describes the v1 configuration format for the Gemini CLI. This format is being deprecated and will be removed in a future version. Please see the [latest configuration documentation](./configuration.md) for information on the new format.

## `settings.json` (v1)

In v1, the `settings.json` file used a flat structure. All settings were placed at the top level of the JSON object.

### Example `settings.json` (v1)

```json
{
  "vimMode": true,
  "preferredEditor": "code",
  "theme": "GitHub",
  "hideBanner": true,
  "hideTips": false,
  "sandbox": "docker",
  "discoveryCommand": "bin/get_tools",
  "callCommand": "bin/call_tool",
  "exclude": ["write_file"],
  "usageStatisticsEnabled": true,
  "modelName": "gemini-1.5-pro-latest",
  "maxSessionTurns": 10,
  "contextFileName": ["CONTEXT.md", "GEMINI.md"],
  "includeDirectories": ["path/to/dir1", "~/path/to/dir2", "../path/to/dir3"],
  "loadFromIncludeDirectories": true,
  "respectGitIgnore": false,
  "excludedEnvVars": ["DEBUG", "DEBUG_MODE", "NODE_ENV"]
}
```
