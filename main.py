import asyncio
import os
import json
import sys
import traceback
from typing import Any, Dict, List, Optional, Union

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from mcp.server import Server, NotificationOptions
from mcp.server.models import InitializationOptions
from mcp.server.sse import SseServerTransport
from mcp.server.stdio import stdio_server
import mcp.types as types

# Load environment variables
load_dotenv()

SN_INSTANCE = os.getenv("SN_INSTANCE", "")
SN_USER = os.getenv("SN_USER", "")
SN_PASS = os.getenv("SN_PASS", "")
MCP_SERVER_URL = os.getenv("MCP_SERVER_URL", "http://localhost:8000")  # For M365 agent to fetch resource

# The ui:// scheme tells hosts this is an MCP App resource.
UI_RESOURCE_URI = "ui://incident-analytics/index.html"
# For M365 Declarative Copilot, use actual HTTP URL
UI_RESOURCE_HTTP_URL = f"{MCP_SERVER_URL}/api/ui"
TEST_UI_HTTP_URL = f"{MCP_SERVER_URL}/api/test-ui"
UI_MIME_TYPE = "text/html"

# --- ServiceNow Client ---

async def get_incidents(days: int = 30) -> List[Dict[str, Any]]:
    """Fetches incidents from ServiceNow."""
    url = f"{SN_INSTANCE}/api/now/table/incident"
    params = {
        "sysparm_limit": 100,
        "sysparm_query": f"opened_at>=javascript:gs.daysAgoStart({days})^ORDERBYDESCopened_at",
        "sysparm_fields": "number,priority,state,category,assignment_group,opened_at",
        "sysparm_display_value": "true"
    }
    
    sys.stderr.write(f"Fetching incidents from ServiceNow: {url}\n")
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, params=params, auth=(SN_USER, SN_PASS), timeout=30.0)
            sys.stderr.write(f"ServiceNow Response: {response.status_code}\n")
            
            # Log the first 200 chars of the body to see if it's HTML or JSON
            body_preview = response.text[:200].replace('\n', ' ')
            sys.stderr.write(f"ServiceNow Body Preview: {body_preview}\n")
            
            response.raise_for_status()
            
            # Check for ServiceNow hibernation
            if "hibernating" in response.text.lower():
                sys.stderr.write("ServiceNow Error: Instance is hibernating.\n")
                raise ValueError("ServiceNow Instance is hibernating. Please wake it up at developer.servicenow.com")

            try:
                result = response.json().get("result", [])
                sys.stderr.write(f"Fetched {len(result)} incidents\n")
                return result
            except Exception as json_err:
                sys.stderr.write(f"JSON Parse Failed. Raw Body: {response.text[:100]}...\n")
                raise json_err
    except Exception as e:
        sys.stderr.write(f"ServiceNow API Error: {str(e)}\n")
        raise

# --- Helper for M365 Declarative Copilot + OpenAI Apps SDK ---

def _create_tool_result(tool_name: str, result: Dict[str, Any]) -> types.CallToolResult:
    """Create CallToolResult with proper metadata for M365 Declarative Copilot + OpenAI Apps SDK."""
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=json.dumps(result))],
        _meta={
            "ui": {
                "resourceUri": UI_RESOURCE_URI,
                "data": result
            },
            "openai/outputTemplate": UI_RESOURCE_URI,
            "structuredContent": result
        }
    )

# --- MCP Server ---

server = Server("servicenow-incident-analytics-mcp")

@server.list_tools()
async def handle_list_tools() -> List[types.Tool]:
    """List available tools with UI metadata."""
    return [
        types.Tool(
            name="hello_world_ui_test",
            description="A simple test tool to verify if Copilot can render a UI widget.",
            inputSchema={"type": "object", "properties": {}},
            _meta={
                "ui": {"resourceUri": "ui://hello_test.html"},
                "openai/outputTemplate": "ui://hello_test.html"
            }
        ),
        types.Tool(
            name="critical_incident_overview",
            description="KPI cards and donut chart data for critical (P1/P2) incidents.",
            inputSchema={
                "type": "object",
                "properties": {
                    "days": {"type": "integer", "description": "Number of days of history to include", "default": 30}
                }
            },
            _meta={
                "ui": {"resourceUri": UI_RESOURCE_URI},
                "openai/outputTemplate": UI_RESOURCE_URI
            }
        ),
        types.Tool(
            name="incident_volume_trend",
            description="Daily volume trends for the last 30 days (line chart data).",
            inputSchema={
                "type": "object",
                "properties": {
                    "days": {"type": "integer", "description": "Number of days of history to include", "default": 30}
                }
            },
            _meta={
                "ui": {"resourceUri": UI_RESOURCE_URI},
                "openai/outputTemplate": UI_RESOURCE_URI
            }
        ),
        types.Tool(
            name="workload_by_assignment_group",
            description="Incident count by assignment group and state (bar chart data).",
            inputSchema={
                "type": "object",
                "properties": {
                    "days": {"type": "integer", "description": "Number of days of history to include", "default": 30}
                }
            },
            _meta={
                "ui": {"resourceUri": UI_RESOURCE_URI},
                "openai/outputTemplate": UI_RESOURCE_URI
            }
        ),
        types.Tool(
            name="category_distribution",
            description="Pie chart data for incident categories.",
            inputSchema={
                "type": "object",
                "properties": {
                    "days": {"type": "integer", "description": "Number of days of history to include", "default": 30}
                }
            },
            _meta={
                "ui": {"resourceUri": UI_RESOURCE_URI},
                "openai/outputTemplate": UI_RESOURCE_URI
            }
        ),
        types.Tool(
            name="priority_vs_category_heatmap",
            description="Heatmap data showing incident density by priority and category.",
            inputSchema={
                "type": "object",
                "properties": {
                    "days": {"type": "integer", "description": "Number of days of history to include", "default": 30}
                }
            },
            _meta={
                "ui": {"resourceUri": UI_RESOURCE_URI},
                "openai/outputTemplate": UI_RESOURCE_URI
            }
        )
    ]

@server.list_resources()
async def handle_list_resources() -> List[types.Resource]:
    """List the UI resource."""
    return [
        types.Resource(
            uri="ui://hello_test.html",
            name="Hello World UI Test",
            description="Static HTML for UI testing",
            mimeType="text/html"
        ),
        types.Resource(
            uri=UI_RESOURCE_URI,
            name="Incident Analytics Dashboard (React)",
            description="Interactive React UI for ServiceNow analytics",
            mimeType=UI_MIME_TYPE
        )
    ]

@server.read_resource()
async def handle_read_resource(uri: str) -> Union[str, bytes]:
    """Serve the single-file React bundle."""
    uri_str = str(uri).strip().rstrip('/')
    sys.stderr.write(f"Reading resource: {uri_str}\n")
    
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    if uri_str == "ui://hello_test.html":
        html_path = os.path.join(base_dir, "test.html")
    elif uri_str == UI_RESOURCE_URI or "incident-analytics/index.html" in uri_str:
        html_path = os.path.join(base_dir, "ui", "dist", "index.html")
    else:
        raise ValueError(f"Unknown resource: {uri_str}")
    
    try:
        with open(html_path, "r", encoding="utf-8") as f:
            html_content = f.read()
        return html_content
    except FileNotFoundError:
        return "<html><body><h1>UI Bundle not found. Run 'npm run build' in the ui directory.</h1></body></html>"

@server.call_tool()
async def handle_call_tool(
    name: str, arguments: Optional[Dict[str, Any]]
) -> types.CallToolResult:
    """Handle tool execution with OpenAI Apps SDK metadata."""
    sys.stderr.write(f"Dispatcher: handle_call_tool triggered for '{name}'\n")
    sys.stderr.write(f"Calling tool: {name} with arguments: {arguments}\n")
    try:
        if name == "hello_world_ui_test":
            result = {"message": "Test successful!"}
            return types.CallToolResult(
                content=[types.TextContent(type="text", text=json.dumps(result))],
                _meta={
                    "ui": {
                        "resourceUri": "ui://hello_test.html",
                        "data": result
                    },
                    "openai/outputTemplate": "ui://hello_test.html",
                    "structuredContent": result
                }
            )

        days = arguments.get("days", 30) if arguments else 30
        incidents = await get_incidents(days)

        if name == "critical_incident_overview":
            critical_incidents = [
                i for i in incidents 
                if (isinstance(i.get("priority"), dict) and i["priority"].get("display_value", "").startswith(("1", "2"))) or 
                   (isinstance(i.get("priority"), str) and i["priority"].startswith(("1", "2")))
            ]
            
            state_counts = {}
            for i in critical_incidents:
                s = i.get("state")
                state = s.get("display_value", "Unknown") if isinstance(s, dict) else str(s)
                state_counts[state] = state_counts.get(state, 0) + 1
            
            active_count = sum(1 for i in critical_incidents if i.get("active") in ("true", True))
            
            result = {
                "kpis": {
                    "total_critical": len(critical_incidents),
                    "active_critical": active_count,
                    "resolved_critical": len(critical_incidents) - active_count
                },
                "donut_data": [{"state": s, "count": c} for s, c in state_counts.items()]
            }
            return _create_tool_result(name, result)

        elif name == "incident_volume_trend":
            daily_volume = {}
            for i in incidents:
                opened_at = i.get("opened_at")
                if not opened_at: continue
                date = opened_at.split(" ")[0]
                daily_volume[date] = daily_volume.get(date, 0) + 1
            
            sorted_dates = sorted(daily_volume.keys())
            result = {
                "line_data": [{"date": d, "count": daily_volume[d]} for d in sorted_dates]
            }
            return _create_tool_result(name, result)

        elif name == "workload_by_assignment_group":
            workload = {}
            all_states = set()
            for i in incidents:
                group_data = i.get("assignment_group")
                group = group_data.get("display_value", "Unassigned") if isinstance(group_data, dict) else str(group_data or "Unassigned")
                
                state_data = i.get("state")
                state = state_data.get("display_value", "Unknown") if isinstance(state_data, dict) else str(state_data or "Unknown")
                
                all_states.add(state)
                if group not in workload: workload[group] = {"group": group}
                workload[group][state] = workload[group].get(state, 0) + 1
            
            for group in workload.values():
                for s in all_states:
                    if s not in group: group[s] = 0
            
            result = {"bar_data": list(workload.values()), "states": list(all_states)}
            return _create_tool_result(name, result)

        elif name == "category_distribution":
            cat_counts = {}
            for i in incidents:
                cat = i.get("category", "Uncategorized")
                cat_counts[cat] = cat_counts.get(cat, 0) + 1
            result = {"pie_data": [{"category": cat, "count": count} for cat, count in cat_counts.items()]}
            sys.stderr.write(f"Category Distribution Result: {json.dumps(result)[:200]}...\n")
            return _create_tool_result(name, result)

        elif name == "priority_vs_category_heatmap":
            heatmap = {}
            for i in incidents:
                cat = i.get("category", "Uncategorized")
                p_data = i.get("priority")
                p_val = p_data.get("display_value", "5") if isinstance(p_data, dict) else str(p_data or "5")
                p_key = f"p{p_val[0]}"
                
                if cat not in heatmap:
                    heatmap[cat] = {"category": cat, "p1": 0, "p2": 0, "p3": 0, "p4": 0, "p5": 0}
                if p_key in heatmap[cat]: heatmap[cat][p_key] += 1
            
            result = {"heatmap_data": list(heatmap.values())}
            return _create_tool_result(name, result)

        else:
            raise ValueError(f"Unknown tool: {name}")

    except Exception as e:
        sys.stderr.write(f"Tool Error: {traceback.format_exc()}\n")
        return types.CallToolResult(
            content=[types.TextContent(type="text", text=f"Error: {str(e)}")],
            isError=True
        )

# --- Web Server Integration ---

app = FastAPI()

# Add CORS middleware for M365 agent access (Teams, Copilot can be on different origin)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # M365 agents may come from various origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sse = SseServerTransport("/sse")

@app.get("/")
async def root():
    return {
        "status": "running",
        "server": "ServiceNow Incident Analytics MCP",
        "endpoints": {
            "sse": "/sse",
            "messages": "/sse",
            "ui": "/api/ui"
        }
    }

@app.get("/api/ui")
async def serve_ui():
    """Serve the React UI bundle for M365 Declarative Agent."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    html_path = os.path.join(base_dir, "ui", "dist", "index.html")
    
    try:
        with open(html_path, "r", encoding="utf-8") as f:
            content = f.read()
        return Response(content=content, media_type="text/html")
    except FileNotFoundError:
        return Response(
            content="<html><body><h1>UI Bundle not found. Run 'npm run build' in the ui directory.</h1></body></html>",
            media_type="text/html",
            status_code=404
        )

@app.get("/api/test-ui")
async def serve_test_ui():
    """Serve the static test HTML for M365 Declarative Agent."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    html_path = os.path.join(base_dir, "test.html")
    try:
        with open(html_path, "r", encoding="utf-8") as f:
            content = f.read()
        return Response(content=content, media_type="text/html")
    except FileNotFoundError:
        return Response(content="test.html not found", status_code=404)

class SilentResponse(Response):
    """A response that does nothing, used when the ASGI response has already been handled."""
    async def __call__(self, scope, receive, send):
        return

@app.api_route("/sse", methods=["GET", "POST"])
async def handle_sse(request: Request):
    """Handle the SSE connection request or incoming messages."""
    if request.method == "POST":
        await sse.handle_post_message(request.scope, request.receive, request._send)
        return SilentResponse()

    client = request.client.host if request.client else "unknown"
    sys.stderr.write(f"New SSE connection request from {client}\n")
    
    async with sse.connect_sse(request.scope, request.receive, request._send) as streams:
        await server.run(
            streams[0],
            streams[1],
            InitializationOptions(
                server_name="servicenow-incident-analytics-mcp",
                server_version="1.0.0",
                capabilities=server.get_capabilities(
                    notification_options=NotificationOptions(),
                    experimental_capabilities={},
                ),
            ),
        )
    return SilentResponse()

@app.post("/messages")
async def handle_messages(request: Request):
    """Handle incoming messages from the client."""
    await sse.handle_post_message(request.scope, request.receive, request._send)
    return SilentResponse()

if __name__ == "__main__":
    import uvicorn

    # Support running via stdio if requested
    if len(sys.argv) > 1 and sys.argv[1] == "--stdio":
        async def run_stdio():
            async with stdio_server() as (read_stream, write_stream):
                await server.run(
                    read_stream,
                    write_stream,
                    InitializationOptions(
                        server_name="servicenow-incident-analytics-mcp",
                        server_version="1.0.0",
                        capabilities=server.get_capabilities(
                            notification_options=NotificationOptions(),
                            experimental_capabilities={},
                        ),
                    ),
                )
        asyncio.run(run_stdio())
    else:
        # Default to SSE Web Server
        sys.stderr.write("Starting ServiceNow MCP SSE Server on http://localhost:8000\n")
        uvicorn.run(app, host="0.0.0.0", port=8000)