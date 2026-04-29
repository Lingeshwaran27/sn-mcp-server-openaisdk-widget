import asyncio
import json
from main import get_incidents, handle_call_tool
import os

async def test_flow():
    print("[SEARCH] Step 1: Testing ServiceNow Connectivity...")
    try:
        incidents = await get_incidents(days=30)
        print(f"[SUCCESS] Retrieved {len(incidents)} incidents from ServiceNow.")
        if incidents:
            print(f"Sample Incident Number: {incidents[0].get('number')}")
    except Exception as e:
        print(f"[ERROR] ServiceNow Error: {e}")
        return

    print("\n[CHART] Step 2: Testing Tool Execution (critical_incident_overview)...")
    try:
        # Simulate an MCP tool call
        result = await handle_call_tool("critical_incident_overview", {"days": 30})
        # MCP returns a list of contents, the first is our JSON text
        json_data = json.loads(result[0].text)
        print("[SUCCESS] Tool Response Structure:")
        print(json.dumps(json_data, indent=2))
        
        if "donut_data" in json_data:
            print("[INFO] Donut Chart Data exists. UI will render correctly.")
    except Exception as e:
        print(f"[ERROR] Tool Error: {e}")

    print("\n[UI] Step 3: Verifying UI Resource Loading...")
    base_dir = os.path.dirname(os.path.abspath(__file__))
    html_path = os.path.join(base_dir, "ui", "dist", "index.html")
    if os.path.exists(html_path):
        size_kb = os.path.getsize(html_path) / 1024
        print(f"[SUCCESS] UI Bundle found at {html_path} ({size_kb:.2f} KB)")
    else:
        print("[ERROR] UI Bundle NOT found! Did you run 'npm run build' in the ui folder?")

if __name__ == "__main__":
    asyncio.run(test_flow())
