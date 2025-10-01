# Gemini CLI Themes

This document describes the available themes for the Gemini CLI and how to create custom themes.

## Available Themes

The Gemini CLI includes a variety of built-in themes. You can set the theme using the `ui.theme` setting in your `settings.json` file.

### Example

```json
{
  "ui": {
    "theme": "GitHub"
  }
}
```

## Custom Themes

You can create your own custom themes by defining them in the `ui.customThemes` setting in your `settings.json` file.

### Example

```json
{
  "ui": {
    "customThemes": {
      "My Custom Theme": {
        "primary": "#ff0000",
        "secondary": "#00ff00",
        "background": "#000000",
        "text": "#ffffff"
      }
    }
  }
}
```
