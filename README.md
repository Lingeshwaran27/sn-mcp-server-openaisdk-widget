# ServiceNow Incident Analytics MCP Server (Python)

A Model Context Protocol (MCP) server providing ServiceNow incident analytics and operational insights.

## Features

- **Priority Breakdown**: Priority 1-5 distribution analysis.
- **State Distribution**: Current lifecycle status of incidents.
- **Trend Detection**: Daily volume analysis for time-series charts.
- **Escalation Risk Detection**: Identifies unassigned critical incidents and high-reassignment risks.
- **Incident Heatmap**: Category/Group vs. Priority matrix.
- **Executive Summary**: High-level KPIs and operational status summary.

## Setup

### Prerequisites

- Python 3.10+
- [uv](https://github.com/astral-sh/uv) (recommended)

### Environment Variables

Create a `.env` file in the root directory:

```env
SN_INSTANCE=https://your-instance.service-now.com
SN_USER=your-username
SN_PASS=your-password
```

### Installation

```bash
uv sync
```

## Running the Server

To run the server via `stdio`:

```bash
uv run main.py
```

## Integration with Copilot / MCP Hosts

Add the following to your MCP host configuration:

```json
{
  "mcpServers": {
    "servicenow-analytics": {
      "command": "uv",
      "args": [
        "--directory",
        "C:/path/to/sn-mcp-server",
        "run",
        "main.py"
      ]
    }
  }
}
```
