import { useEffect, useState } from 'react';
import { 
  BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  AreaChart, Area
} from 'recharts';
import { 
  Activity, TrendingUp, Users, PieChart as PieIcon, Grid,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { MousePointerClick, Check } from 'lucide-react';

// --- Theme Hooks (Simulated from Reference) ---
const useThemeColors = () => {
  // Simple check for dark mode; Copilot often uses dark mode
  const isDark = true; // Defaulting to dark for premium look
  
  return {
    brand: '#58a6ff',
    brandLight: 'rgba(88, 166, 255, 0.1)',
    textPrimary: isDark ? '#f0f6fc' : '#1f2328',
    textSecondary: isDark ? '#8b949e' : '#656d76',
    cardBg: isDark ? 'rgba(22, 27, 34, 0.7)' : 'rgba(255, 255, 255, 0.8)',
    divider: isDark ? '#30363d' : '#d0d7de',
    success: '#3fb950',
    warning: '#d29922',
    danger: '#f85149',
  };
};

// --- Types ---

interface ToolData {
  tool: string;
  data: any;
}

// --- Components ---

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card" style={{ padding: '8px 12px', background: 'rgba(22, 27, 34, 0.9)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <p style={{ margin: 0, fontSize: '12px', fontWeight: 600 }}>{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ margin: 0, fontSize: '12px', color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const PromptAction = ({ label, prompt }: { label: string; prompt: string }) => {
  const [copied, setCopied] = useState(false);
  const t = useThemeColors();

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    // Copy to clipboard - the "Prompt Action" pattern
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button 
      onClick={handleAction}
      className="prompt-action-btn"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 8px',
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: 600,
        background: t.brandLight,
        color: t.brand,
        border: `1px solid ${t.brand}33`,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        marginTop: '8px'
      }}
    >
      {copied ? <Check size={12} /> : <MousePointerClick size={12} />}
      {label}
    </button>
  );
};

const CriticalOverview = ({ data }: { data: any }) => {
  const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#8b949e'];
  
  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="chart-title">
        <AlertCircle size={18} color="#f85149" /> Critical Incident Intelligence
      </div>
      
      <div className="kpi-grid">
        <div className="glass-card kpi-card">
          <div className="kpi-label">Total P1/P2</div>
          <div className="kpi-value" style={{ color: '#f85149' }}>{data.kpis.total_critical}</div>
        </div>
        <div className="glass-card kpi-card">
          <div className="kpi-label">Active</div>
          <div className="kpi-value" style={{ color: '#d29922' }}>{data.kpis.active_critical}</div>
        </div>
        <div className="glass-card kpi-card">
          <div className="kpi-label">Resolution Rate</div>
          <div className="kpi-value" style={{ color: '#3fb950' }}>
            {data.kpis.total_critical > 0 
              ? Math.round((data.kpis.resolved_critical / data.kpis.total_critical) * 100) 
              : 0}%
          </div>
        </div>
      </div>

      <div className="chart-container glass-card" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.donut_data}
              innerRadius="60%"
              outerRadius="80%"
              paddingAngle={5}
              dataKey="count"
              nameKey="state"
            >
              {data.donut_data.map((_: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="bottom" height={36}/>
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <PromptAction label="List Critical Incidents" prompt="List all P1 and P2 incidents from ServiceNow" />
        <PromptAction label="Show Incident Details" prompt="Show details for the most recent critical incident" />
      </div>
    </div>
  );
};

const VolumeTrend = ({ data }: { data: any }) => {
  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="chart-title">
        <TrendingUp size={18} color="#58a6ff" /> 30-Day Incident Volume
      </div>
      <div className="chart-container glass-card" style={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.line_data}>
            <defs>
              <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#58a6ff" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#58a6ff" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" hide />
            <YAxis />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="count" stroke="#58a6ff" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const WorkloadChart = ({ data }: { data: any }) => {
  const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#8b949e'];
  
  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="chart-title">
        <Users size={18} color="#3fb950" /> Team Workload Distribution
      </div>
      <div className="chart-container glass-card" style={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.bar_data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" />
            <YAxis dataKey="group" type="category" width={100} fontSize={10} />
            <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(255,255,255,0.05)'}} />
            <Legend />
            {data.states.map((state: string, index: number) => (
              <Bar key={state} dataKey={state} stackId="a" fill={COLORS[index % COLORS.length]} radius={index === data.states.length - 1 ? [0, 4, 4, 0] : [0, 0, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const CategoryPie = ({ data }: { data: any }) => {
  const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#db61a2', '#8965e0', '#31c1cc'];
  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="chart-title">
        <PieIcon size={18} color="#d29922" /> Category Distribution
      </div>
      <div className="chart-container glass-card" style={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.pie_data}
              innerRadius="0%"
              outerRadius="70%"
              dataKey="count"
              nameKey="category"
              label={({name, percent}) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
              labelLine={false}
            >
              {data.pie_data.map((_: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const PriorityHeatmap = ({ data }: { data: any }) => {
  const getIntensity = (val: number) => {
    if (val === 0) return 'rgba(255,255,255,0.03)';
    const opacity = Math.min(0.2 + (val * 0.15), 0.9);
    return `rgba(88, 166, 255, ${opacity})`;
  };

  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="chart-title">
        <Grid size={18} color="#8965e0" /> Priority Hotspots
      </div>
      <div className="glass-card" style={{ flex: 1, padding: '12px', overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '4px' }}>
          <thead>
            <tr>
              <th style={{ width: '80px' }}></th>
              {['P1', 'P2', 'P3', 'P4', 'P5'].map(p => (
                <th key={p} style={{ fontSize: '10px', color: '#8b949e', textAlign: 'center', padding: '4px' }}>{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.heatmap_data.map((row: any) => (
              <tr key={row.category}>
                <td style={{ fontSize: '10px', color: '#f0f6fc', fontWeight: 500, padding: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80px' }}>
                  {row.category}
                </td>
                {[1, 2, 3, 4, 5].map(p => {
                  const val = row[`p${p}`] || 0;
                  return (
                    <td key={p} className="heatmap-cell" style={{ background: getIntensity(val), height: '24px', textAlign: 'center' }}>
                      {val > 0 ? val : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- App Root ---

export default function App() {
  const [toolCall, setToolCall] = useState<ToolData | null>(null);

  useEffect(() => {
    // Logger to debug data detection
    const log = (msg: string, data?: any) => {
      console.log(`[MCP-UI] ${msg}`, data || '');
      console.error(`[MCP-UI] ${msg}`, data || ''); // Also log to stderr for visibility
    };

    log("useEffect: Starting data detection");

    // ===== PATTERN 1: Check URL params =====
    const params = new URLSearchParams(window.location.search);
    const toolParam = params.get('tool');
    const dataParam = params.get('data');
    
    if (toolParam && dataParam) {
      try {
        log("Pattern 1: Found tool in URL params", { tool: toolParam });
        setToolCall({ tool: toolParam, data: JSON.parse(dataParam) });
        return;
      } catch (e) {
        log("Pattern 1: Failed to parse URL data", e);
      }
    }

    // ===== PATTERN 2: M365 Declarative Copilot + OpenAI Apps SDK =====
    // The primary path should be listening to message events, but we keep this as fallback
    const checkM365Data = () => {
      const openai = (window as any).openai;
      if (!openai) return false;

      // Check multiple possible locations where OpenAI SDK stores tool data
      // M365/OpenAI Apps SDK sets data via window.openai.toolOutput
      const data = 
        openai.toolOutput ||
        openai.structuredContent ||
        openai.toolInput?.structuredContent;

      if (data && typeof data === 'object') {
        log("Pattern 2: Found M365/OpenAI data", { hasData: !!data });
        const toolName = openai.toolInput?.name || 'critical_incident_overview';
        setToolCall({ tool: toolName, data });
        return true;
      }
      return false;
    };

    if (checkM365Data()) return;

    // Listen for OpenAI SDK ready event
    const handleOpenAIReady = () => {
      log("Event: openai:set_globals fired");
      checkM365Data();
    };
    window.addEventListener('openai:set_globals', handleOpenAIReady);

    const handleToolOutput = () => {
      log("Event: openai:tool_output fired");
      checkM365Data();
    };
    window.addEventListener('openai:tool_output', handleToolOutput);

    // ===== PATTERN 3: Listen for postMessage from parent iframe (Primary Path) =====
    const handleMessage = (event: MessageEvent) => {
      log("Message received from parent", { origin: event.origin, dataType: typeof event.data });
      const data = event.data;
      if (!data) return;

      let parsedData = data;
      if (typeof data === 'string') {
        try {
          parsedData = JSON.parse(data);
        } catch (e) {
          return;
        }
      }

      // PRIMARY CHECK: Standard MCP UI notification for tool result
      if (parsedData.type === 'ui/notifications/tool-result' || parsedData.method === 'ui/notifications/tool-result') {
        const payload = parsedData.params || parsedData;
        const toolName = payload.name || payload.toolName;
        const toolResult = payload.content?.[0]?.text ? JSON.parse(payload.content[0].text) : (payload.data || payload.structuredContent);
        
        if (toolResult) {
          log("Message: Found ui/notifications/tool-result");
          setToolCall({ tool: toolName || 'critical_incident_overview', data: toolResult });
          return;
        }
      }

      // Check for OpenAI specific message type
      if (parsedData.type === 'openai:set_globals' || parsedData.type === 'openai:tool_output') {
        log("Message: OpenAI type message detected");
        checkM365Data();
        return;
      }

      // Fallback: Detect tool name and data from various common host patterns
      const toolName = parsedData.tool || parsedData.toolName || parsedData.name || parsedData.tool_name;
      const toolResult = parsedData.data || parsedData.result || parsedData.output || parsedData.tool_result;

      if (toolName && toolResult) {
        log("Message: Found tool and result", { tool: toolName });
        setToolCall({ tool: toolName, data: toolResult });
        return;
      }

      if (parsedData.meta?.ui?.data || parsedData.meta?.structuredContent) {
        log("Message: Found meta.ui.data structure");
        setToolCall({
          tool: toolName || 'critical_incident_overview',
          data: parsedData.meta.ui?.data || parsedData.meta.structuredContent
        });
        return;
      }

      if (parsedData.content && Array.isArray(parsedData.content)) {
        const textContent = parsedData.content.find((c: any) => c.type === 'text');
        if (textContent && textContent.text) {
          try {
            const parsed = JSON.parse(textContent.text);
            log("Message: Found content array with JSON text");
            setToolCall({
              tool: toolName || 'critical_incident_overview',
              data: parsed
            });
            return;
          } catch (e) {}
        }
      }

      if (parsedData.structuredContent && typeof parsedData.structuredContent === 'object') {
        log("Message: Found structuredContent at root");
        setToolCall({
          tool: toolName || 'critical_incident_overview',
          data: parsedData.structuredContent
        });
        return;
      }
    };

    window.addEventListener('message', handleMessage);

    // Notify host that UI is ready (some hosts require this)
    window.parent.postMessage({ type: 'mcp-ui-ready' }, '*');

    // ===== PATTERN 5: Simulate data if running locally in dev mode =====
    const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isDev && !toolParam) {
      setTimeout(() => {
        if (!toolCall) {  // Only set if no data received yet
          log("Dev mode: Setting demo data");
          setToolCall({
            tool: 'critical_incident_overview',
            data: {
              kpis: { total_critical: 12, active_critical: 8, resolved_critical: 4 },
              donut_data: [
                { state: 'New', count: 3 },
                { state: 'In Progress', count: 5 },
                { state: 'Awaiting Info', count: 2 },
                { state: 'Resolved', count: 2 }
              ]
            }
          });
        }
      }, 1000);
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('openai:set_globals', handleOpenAIReady);
      window.removeEventListener('openai:tool_output', handleToolOutput);
    };
  }, []);

  const renderContent = () => {
    if (!toolCall) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
          <Activity className="animate-pulse" size={48} color="#58a6ff" />
          <p style={{ color: '#8b949e', fontSize: '14px' }}>Waiting for ServiceNow telemetry...</p>
        </div>
      );
    }

    const { tool, data } = toolCall;

    switch (tool) {
      case 'critical_incident_overview':
        return <CriticalOverview data={data} />;
      case 'incident_volume_trend':
        return <VolumeTrend data={data} />;
      case 'workload_by_assignment_group':
        return <WorkloadChart data={data} />;
      case 'category_distribution':
        return <CategoryPie data={data} />;
      case 'priority_vs_category_heatmap':
        return <PriorityHeatmap data={data} />;
      default:
        return (
          <div className="glass-card">
            <h3>Unknown Visual Tool: {tool}</h3>
            <pre style={{ fontSize: '10px', overflow: 'auto' }}>{JSON.stringify(data, null, 2)}</pre>
          </div>
        );
    }
  };

  return (
    <div className="dashboard-container">
      <AnimatePresence mode="wait">
        <motion.div
          key={toolCall?.tool || 'loading'}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.3 }}
          style={{ height: '100%' }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
