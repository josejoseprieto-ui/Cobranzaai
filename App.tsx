import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  Wallet, 
  TrendingUp,
  Bell,
  BrainCircuit,
  RefreshCw,
  RotateCw
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Components
import { StatsCard } from './components/StatsCard';
import { ClientList } from './components/ClientList';
import { ClientDetail } from './components/ClientDetail';

// Types & Services
import { Client, Payment, Charge, ViewState } from './types';
import { generateFinancialInsight, getExchangeRateVES } from './services/geminiService';

// Mock Data
const INITIAL_CLIENTS: Client[] = [
  {
    id: '1',
    name: 'Empresa Constructora S.A.',
    email: 'pagos@constructorasa.com',
    phone: '+52 55 1234 5678',
    totalDebt: 15000,
    dueDate: '2023-10-15', // Past due
    status: 'overdue',
    description: 'Materiales de construcción',
    charges: [
      { id: 'c1', amount: 15000, date: '2023-09-01', description: 'Pedido #405 - Cemento y Varilla' }
    ],
    payments: [
      { id: 'p1', amount: 2000, date: '2023-09-01', note: 'Anticipo' }
    ]
  },
  {
    id: '2',
    name: 'Juan Pérez',
    email: 'juan.perez@email.com',
    phone: '+52 55 8765 4321',
    totalDebt: 5000,
    dueDate: '2023-12-01', // Future
    status: 'active',
    description: 'Consultoría de Software',
    charges: [
      { id: 'c2', amount: 5000, date: '2023-10-20', description: 'Consultoría Octubre' }
    ],
    payments: []
  },
  {
    id: '3',
    name: 'Restaurante El Sabor',
    email: 'admin@elsabor.com',
    phone: '+52 33 4455 6677',
    totalDebt: 8500,
    dueDate: '2023-11-05',
    status: 'settled',
    description: 'Marketing Digital',
    charges: [
      { id: 'c3', amount: 8500, date: '2023-10-05', description: 'Campaña Redes Sociales Q4' }
    ],
    payments: [
      { id: 'p2', amount: 8500, date: '2023-11-01', note: 'Pago completo' }
    ]
  },
  {
    id: '4',
    name: 'Ana Martínez',
    email: 'ana.mtz@design.com',
    phone: '+52 81 1122 3344',
    totalDebt: 3200,
    dueDate: '2023-10-28', // Just overdue
    status: 'overdue',
    description: 'Diseño Gráfico',
    charges: [
      { id: 'c4', amount: 3200, date: '2023-10-15', description: 'Diseño de Logotipo e Identidad' }
    ],
    payments: [
      { id: 'p3', amount: 1000, date: '2023-10-01', note: 'Primer plazo' }
    ]
  }
];

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.DASHBOARD);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [insight, setInsight] = useState<string>('');
  const [exchangeRate, setExchangeRate] = useState<number>(36.5); // Default VES/USD rate
  const [isRateLoading, setIsRateLoading] = useState(false);

  // Derived Stats
  const totalDebt = clients.reduce((acc, c) => acc + c.totalDebt, 0);
  const totalCollected = clients.reduce((acc, c) => acc + c.payments.reduce((p, pay) => p + pay.amount, 0), 0);
  const pendingDebt = totalDebt - totalCollected;
  const overdueClientsCount = clients.filter(c => c.status === 'overdue').length;

  // Load AI insight on mount
  useEffect(() => {
    const fetchInsight = async () => {
      const advice = await generateFinancialInsight(clients);
      setInsight(advice);
    };
    fetchInsight();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  const handleFetchExchangeRate = async () => {
    setIsRateLoading(true);
    const rate = await getExchangeRateVES();
    if (rate) {
      setExchangeRate(rate);
    } else {
      alert("No se pudo obtener la tasa automáticamente. Por favor ingrésela manualmente.");
    }
    setIsRateLoading(false);
  };

  const handleSelectClient = (client: Client) => {
    setSelectedClient(client);
    setView(ViewState.CLIENT_DETAIL);
  };

  const handleUpdateDueDate = (clientId: string, newDate: string) => {
    setClients(prevClients => prevClients.map(client => {
      if (client.id === clientId) {
        let newStatus = client.status;
        
        if (client.status !== 'settled') {
            const todayStr = new Date().toISOString().split('T')[0];
            newStatus = newDate < todayStr ? 'overdue' : 'active';
        }

        const updatedClient = {
          ...client,
          dueDate: newDate,
          status: newStatus
        };
        
        if (selectedClient && selectedClient.id === clientId) {
          setSelectedClient(updatedClient);
        }
        
        return updatedClient;
      }
      return client;
    }));
  };

  const handleAddCharge = (clientId: string, amount: number, description: string, date: string) => {
    const newCharge: Charge = {
      id: Date.now().toString(),
      amount,
      date,
      description
    };

    setClients(prevClients => prevClients.map(client => {
      if (client.id === clientId) {
        const updatedCharges = [...client.charges, newCharge];
        const newTotalDebt = updatedCharges.reduce((sum, c) => sum + c.amount, 0);
        const totalPaid = client.payments.reduce((sum, p) => sum + p.amount, 0);
        
        let newStatus: Client['status'] = 'active';
        if (totalPaid >= newTotalDebt) {
          newStatus = 'settled';
        } else {
          newStatus = new Date(client.dueDate) < new Date() ? 'overdue' : 'active';
        }

        const updatedClient = {
          ...client,
          charges: updatedCharges,
          totalDebt: newTotalDebt,
          status: newStatus
        };

        if (selectedClient && selectedClient.id === clientId) {
          setSelectedClient(updatedClient);
        }
        
        return updatedClient;
      }
      return client;
    }));
  };

  const handleAddPayment = (clientId: string, amount: number, note: string) => {
    const newPayment: Payment = {
      id: Date.now().toString(),
      amount,
      date: new Date().toISOString(),
      note
    };

    setClients(prevClients => prevClients.map(client => {
      if (client.id === clientId) {
        const updatedPayments = [...client.payments, newPayment];
        const newTotalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
        
        let newStatus: Client['status'] = client.status;
        if (newTotalPaid >= client.totalDebt) {
          newStatus = 'settled';
        } else if (client.status === 'settled' && newTotalPaid < client.totalDebt) {
          newStatus = new Date(client.dueDate) < new Date() ? 'overdue' : 'active';
        }

        const updatedClient = {
          ...client,
          payments: updatedPayments,
          status: newStatus
        };
        
        if (selectedClient && selectedClient.id === clientId) {
          setSelectedClient(updatedClient);
        }
        
        return updatedClient;
      }
      return client;
    }));
  };

  // Chart Data
  const chartData = [
    { name: 'Total', value: totalDebt },
    { name: 'Cobrado', value: totalCollected },
    { name: 'Pendiente', value: pendingDebt },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 fixed h-full hidden md:flex flex-col z-10">
        <div className="p-6 flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Wallet className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">CobranzaAI</h1>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-2">
          <button 
            onClick={() => setView(ViewState.DASHBOARD)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${view === ViewState.DASHBOARD ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </button>
          <button 
            onClick={() => setView(ViewState.CLIENTS)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${view === ViewState.CLIENTS ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Users className="w-5 h-5" />
            Clientes
          </button>
        </nav>

        <div className="px-4 py-2">
          <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
            <label className="text-xs text-gray-500 font-medium mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1"><RefreshCw className="w-3 h-3" /> Tasa (VES/$)</span>
              <button 
                onClick={handleFetchExchangeRate}
                disabled={isRateLoading}
                className={`text-indigo-600 hover:text-indigo-800 transition-colors ${isRateLoading ? 'animate-spin' : ''}`}
                title="Sincronizar con Google Finance"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </label>
            <div className="relative">
              <input 
                type="number" 
                value={exchangeRate}
                onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-gray-200 rounded px-2 py-1.5 text-sm text-gray-900 focus:ring-1 focus:ring-indigo-500 outline-none pr-8"
                step="0.01"
              />
              <span className="absolute right-2 top-1.5 text-xs text-gray-400">VES</span>
            </div>
            {isRateLoading && <span className="text-[10px] text-indigo-500 mt-1 block">Actualizando...</span>}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-4 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h4 className="font-bold text-sm mb-1">Plan Pro</h4>
              <p className="text-xs text-indigo-100 mb-3">Desbloquea análisis avanzados de IA.</p>
              <button className="text-xs bg-white text-indigo-600 px-2 py-1 rounded font-bold">Ver planes</button>
            </div>
            <BrainCircuit className="absolute -right-2 -bottom-2 w-16 h-16 text-white opacity-10" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto h-screen">
        {/* Mobile Header */}
        <div className="md:hidden flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Wallet className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">CobranzaAI</h1>
          </div>
          <button onClick={() => setView(view === ViewState.DASHBOARD ? ViewState.CLIENTS : ViewState.DASHBOARD)}>
            {view === ViewState.DASHBOARD ? <Users className="w-6 h-6 text-gray-600" /> : <LayoutDashboard className="w-6 h-6 text-gray-600" />}
          </button>
        </div>

        {/* AI Insight Banner */}
        {view === ViewState.DASHBOARD && (
          <div className="mb-8 bg-white rounded-xl p-4 border border-indigo-100 shadow-sm flex gap-4 items-start animate-in slide-in-from-top-2">
            <div className="p-2 bg-indigo-100 rounded-lg shrink-0">
              <BrainCircuit className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">Insight de Cobranza (IA)</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {insight || "Analizando comportamiento de pagos..."}
              </p>
            </div>
          </div>
        )}

        {/* View Rendering */}
        {view === ViewState.DASHBOARD && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard 
                title="Total Cartera" 
                value={`$${totalDebt.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`} 
                icon={DollarSign} 
                colorClass="bg-blue-500" 
                trend="+12% vs mes anterior"
              />
              <StatsCard 
                title="Recuperado" 
                value={`$${totalCollected.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`} 
                icon={TrendingUp} 
                colorClass="bg-emerald-500" 
                trend="+5% esta semana"
              />
              <StatsCard 
                title="Pendiente" 
                value={`$${pendingDebt.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`} 
                icon={Wallet} 
                colorClass="bg-amber-500" 
              />
              <StatsCard 
                title="Clientes en Mora" 
                value={overdueClientsCount.toString()} 
                icon={Bell} 
                colorClass="bg-rose-500" 
                trend="Acción requerida"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="font-bold text-gray-800 mb-6">Distribución de Cartera</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} />
                      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : index === 1 ? '#10b981' : '#f59e0b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-gray-800">Actividad Reciente</h3>
                  <button className="text-sm text-indigo-600 font-medium hover:underline">Ver todo</button>
                </div>
                <div className="space-y-4">
                  {clients.flatMap(c => c.payments.map(p => ({ ...p, clientName: c.name, type: 'payment' })))
                    .concat(clients.flatMap(c => c.charges.map(ch => ({ id: ch.id, amount: ch.amount, date: ch.date, clientName: c.name, type: 'charge', note: ch.description }))))
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 5)
                    .map((item, idx) => (
                      <div key={`${item.type}-${item.id}-${idx}`} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.type === 'payment' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                            <DollarSign className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.clientName}</p>
                            <p className="text-xs text-gray-500">{new Date(item.date).toLocaleDateString()} - {item.type === 'payment' ? 'Pago' : 'Cargo'}</p>
                          </div>
                        </div>
                        <span className={`text-sm font-bold ${item.type === 'payment' ? 'text-emerald-600' : 'text-blue-600'}`}>
                          {item.type === 'payment' ? '+' : ''}${item.amount.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === ViewState.CLIENTS && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
            <ClientList 
              clients={clients} 
              onSelectClient={handleSelectClient} 
              exchangeRate={exchangeRate}
            />
          </div>
        )}

        {view === ViewState.CLIENT_DETAIL && selectedClient && (
          <ClientDetail 
            client={selectedClient} 
            onBack={() => setView(ViewState.CLIENTS)}
            onAddPayment={handleAddPayment}
            onAddCharge={handleAddCharge}
            onUpdateDueDate={handleUpdateDueDate}
            exchangeRate={exchangeRate}
          />
        )}
      </main>
    </div>
  );
};

export default App;
