# Gemini CLI Telemetry

This document describes how to configure telemetry for the Gemini CLI.

## Enabling Telemetry

Telemetry is disabled by default. To enable telemetry, set the `telemetry.enabled` setting to `true` in your `settings.json` file.

### Example

```json
{
  "telemetry": {
    "enabled": true
  }
}
```

## Telemetry Targets

The Gemini CLI supports two telemetry targets: `local` and `gcp`.

### Local

When the target is `local`, telemetry is written to a local file. You can specify the file path using the `telemetry.outfile` setting.

#### Example

```json
{
  "telemetry": {
    "enabled": true,
    "target": "local",
    "outfile": "/var/log/gemini-cli.log"
  }
}
```

### GCP

When the target is `gcp`, telemetry is sent to Google Cloud. You need to set the `OTLP_GOOGLE_CLOUD_PROJECT` environment variable to your Google Cloud project ID.

#### Example

```bash
export OTLP_GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_ID"
```

## OTLP Endpoint

You can specify the OTLP endpoint for telemetry using the `telemetry.otlpEndpoint` and `telemetry.otlpProtocol` settings.

### Example

```json
{
  "telemetry": {
    "enabled": true,
    "target": "gcp",
    "otlpEndpoint": "http://localhost:4317",
    "otlpProtocol": "grpc"
  }
}
```

## Logging Prompts

By default, the content of user prompts is not included in the telemetry. To enable logging of prompts, set the `telemetry.logPrompts` setting to `true`.

### Example

```json
{
  "telemetry": {
    "enabled": true,
    "logPrompts": true
  }
}
```

## Using an External Collector

To use an external OTLP collector, set the `telemetry.useCollector` setting to `true`.

### Example

```json
{
  "telemetry": {
    "enabled": true,
    "useCollector": true
  }
}
```
