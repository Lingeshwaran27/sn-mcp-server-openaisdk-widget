# M365 Declarative Copilot + React UI Setup Guide

## Problem Fixed
The React UI wasn't displaying when the M365 Declarative Agent called tools because:
1. **Invalid Resource URI Scheme**: The agent was trying to use `ui://` scheme which M365 Declarative Copilot doesn't recognize
2. **Missing HTTP Endpoint**: The agent needs a real HTTP URL it can fetch to get the HTML

## Solution Implemented

### Changes Made:

#### 1. **Added HTTP UI Endpoint** (`/api/ui`)
- M365 agent now fetches the React UI from `http://localhost:8000/api/ui`
- FastAPI serves the built HTML bundle from `ui/dist/index.html`
- CORS middleware enabled so the agent can load the UI in an iframe

#### 2. **Updated Metadata Format**
- Tool results now include `UI_RESOURCE_HTTP_URL` instead of `ui://` scheme
- Metadata correctly points M365 agent to fetch the HTTP endpoint:
  ```python
  _meta={
      "openai/outputTemplate": UI_RESOURCE_HTTP_URL,  # For M365/OpenAI
      "ui": {
          "resourceUri": UI_RESOURCE_HTTP_URL,  # Actual HTTP URL
          "data": result  # Tool output data
      },
      "structuredContent": result
  }
  ```

#### 3. **Environment Configuration**
- Added `MCP_SERVER_URL` environment variable in `.env`
- Set to `http://localhost:8000` for local dev
- For deployed scenarios (Teams, Copilot), update to your public URL

## How to Use

### Local Development
```bash
# 1. Start the MCP server (it will serve on http://localhost:8000)
python main.py

# 2. Your M365 Declarative Agent should now:
# - Call tools successfully (200 OK)
# - Fetch the React UI from /api/ui
# - Display the UI in an iframe with tool data
```

### Production / Deployed Setup
If deploying to cloud, set the public URL in `.env`:
```env
MCP_SERVER_URL=https://your-mcp-server-domain.com
```

### Using with DevTunnel (for M365 testing)
If using Microsoft DevTunnel to expose local server to M365:
```bash
# Start devtunnel
devtunnel host -p 8000

# Get the public URL, then set in .env
MCP_SERVER_URL=https://your-devtunnel-url.devtunnels.ms
```

## Verification

Check that the UI endpoint works:
```bash
curl http://localhost:8000/api/ui
```

You should get back the full HTML bundle with React app.

## Data Flow

1. **M365 Agent calls tool** → MCP server `/sse` endpoint
2. **Tool executes** → Returns `CallToolResult` with:
   - Tool output data in `structuredContent`
   - Pointer to UI at `UI_RESOURCE_HTTP_URL` in metadata
3. **Agent fetches UI** → Makes HTTP GET to `/api/ui` endpoint
4. **UI loads with data** → React app receives data via `window.openai.structuredContent`
5. **Chart displays** → React component renders visualization

## Troubleshooting

### UI Still Not Displaying
- Check browser console for errors (F12 → Console)
- Verify `/api/ui` endpoint returns HTML: `curl http://localhost:8000/api/ui`
- Check agent logs for HTTP requests to `/api/ui`

### CORS Errors
- CORS middleware is enabled for all origins
- If still getting CORS errors, check if agent is making request from sandboxed context
- May need to configure specific allowed origins in `.env`

### Data Not Appearing in UI
- Check browser console for `[MCP-UI]` log messages
- Verify tool result includes `structuredContent` with data
- Check `window.openai.structuredContent` in browser DevTools console
