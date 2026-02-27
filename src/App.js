import React, { useState, useEffect, useMemo } from 'react';
import { 
  Home, 
  PlusCircle, 
  List, 
  Wallet, 
  PieChart, 
  Download, 
  Image as ImageIcon,
  CheckCircle,
  X,
  Link as LinkIcon
} from 'lucide-react';

// --- Google Sheets URL (นำ URL ที่ได้จาก Apps Script มาใส่ตรงนี้) ---
const GOOGLE_SHEETS_URL = process.env.REACT_APP_GOOGLE_SHEETS_URL;

// --- Configuration & Mock Data ---
const INITAL_WALLETS = [
  { id: '1', name: 'เงินสด', balance: 0, color: 'bg-green-200', text: 'text-green-800' },
  { id: '2', name: 'ธนาคาร A', balance: 0, color: 'bg-blue-200', text: 'text-blue-800' },
];

const CATEGORIES = {
  expense: [
    { id: 'e1', name: 'อาหาร', icon: '🍔', color: 'bg-orange-100' },
    { id: 'e2', name: 'เดินทาง', icon: '🚌', color: 'bg-blue-100' },
    { id: 'e3', name: 'ช้อปปิ้ง', icon: '🛍️', color: 'bg-pink-100' },
    { id: 'e4', name: 'บิลต่างๆ', icon: '🧾', color: 'bg-purple-100' },
    { id: 'e5', name: 'บันเทิง', icon: '🍿', color: 'bg-yellow-100' },
    { id: 'e6', name: 'อื่นๆ', icon: '✨', color: 'bg-gray-100' },
  ],
  income: [
    { id: 'i1', name: 'เงินเดือน', icon: '💰', color: 'bg-green-100' },
    { id: 'i2', name: 'งานเสริม', icon: '💻', color: 'bg-blue-100' },
    { id: 'i3', name: 'โบนัส', icon: '🎁', color: 'bg-red-100' },
    { id: 'i4', name: 'อื่นๆ', icon: '✨', color: 'bg-gray-100' },
  ]
};

// --- Main Application Component ---
export default function App() {
  const [view, setView] = useState('dashboard'); // dashboard, add, history, wallets
  
  // โหลดข้อมูลจาก Local Storage แทน Firebase
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('cutebudget_txs');
    return saved ? JSON.parse(saved) : [];
  });
  const [wallets, setWallets] = useState(() => {
    const saved = localStorage.getItem('cutebudget_wallets');
    return saved ? JSON.parse(saved) : INITAL_WALLETS;
  });
  const [html2canvasLoaded, setHtml2canvasLoaded] = useState(false);

  // บันทึกลง Local Storage เมื่อมีการเปลี่ยนแปลง
  useEffect(() => {
    localStorage.setItem('cutebudget_txs', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('cutebudget_wallets', JSON.stringify(wallets));
  }, [wallets]);

  // Inject Google Font & html2canvas script
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @import url('https://fonts.googleapis.com/css2?family=Mali:wght@400;500;600;700&display=swap');
      body { font-family: 'Mali', sans-serif; background-color: #fdf2f8; } /* bg-pink-50 */
      @media print {
        .no-print { display: none !important; }
        .print-area { width: 100% !important; max-width: none !important; margin: 0 !important; box-shadow: none !important; }
        body { background-color: white; }
      }
      .hide-scrollbar::-webkit-scrollbar { display: none; }
    `;
    document.head.appendChild(style);

    const script = document.createElement('script');
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
    script.onload = () => setHtml2canvasLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.head.removeChild(style);
      document.body.removeChild(script);
    };
  }, []);

  // Calculate current balances based on transactions
  const calculatedWallets = useMemo(() => {
    return wallets.map(wallet => {
      const walletTxs = transactions.filter(t => t.walletId === wallet.id);
      const balance = walletTxs.reduce((acc, curr) => {
        if (curr.type === 'income') return acc + curr.amount;
        if (curr.type === 'expense') return acc - curr.amount;
        return acc;
      }, wallet.balance); // Start with initial balance if any
      return { ...wallet, currentBalance: balance };
    });
  }, [wallets, transactions]);

  const addTransaction = async (tx) => {
    const newTx = { ...tx, id: Date.now().toString(), date: new Date().toISOString() };
    
    // 1. อัปเดต UI ทันที (เก็บลง Local Storage)
    setTransactions([newTx, ...transactions]);
    setView('dashboard');

    // 2. ส่งข้อมูลไปเก็บที่ Google Sheets (แบบ Background)
    if (GOOGLE_SHEETS_URL) {
      try {
        const sheetData = {
          date: new Date(newTx.date).toLocaleString('th-TH'),
          type: newTx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
          amount: newTx.amount,
          category: newTx.category.name,
          walletId: newTx.walletId, // หรือใส่เป็นชื่อกระเป๋าแทนก็ได้
          note: newTx.note || '-'
        };

        await fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors', // จำเป็นสำหรับการยิงเข้า Google Script
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sheetData)
        });
        console.log('บันทึกลง Google Sheets สำเร็จ!');
      } catch (error) {
        console.error('ไม่สามารถบันทึกลง Google Sheets ได้:', error);
      }
    }
  };

  return (
    <div className="min-h-screen bg-pink-50 flex justify-center text-gray-800">
      {/* Mobile Wrapper */}
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl relative pb-20 sm:border-x-4 border-pink-100 print-area">
        
        {/* Header */}
        <header className="pt-8 pb-4 px-6 bg-gradient-to-b from-pink-100 to-white no-print">
          <h1 className="text-2xl font-bold text-pink-500 flex items-center gap-2">
            <span className="text-3xl">🐷</span> CuteBudget
          </h1>
          <p className="text-sm text-gray-500 mt-1">จดง่าย สรุปไว สไตล์คิวท์ๆ</p>
        </header>

        {/* Content Area */}
        <main className="px-6 py-2 h-full">
          {view === 'dashboard' && (
             <Dashboard 
                transactions={transactions} 
                wallets={calculatedWallets} 
                html2canvasLoaded={html2canvasLoaded} 
             />
          )}
          {view === 'add' && <AddTransaction onSave={addTransaction} wallets={calculatedWallets} onCancel={() => setView('dashboard')} />}
          {view === 'history' && <TransactionHistory transactions={transactions} wallets={calculatedWallets} />}
          {view === 'wallets' && <WalletManager wallets={calculatedWallets} setWallets={setWallets} />}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-100 rounded-t-3xl shadow-[0_-10px_20px_rgba(0,0,0,0.05)] px-6 py-3 flex justify-between items-center z-50 no-print pb-safe">
          <NavButton icon={<Home />} label="หน้าหลัก" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
          <NavButton icon={<List />} label="ประวัติ" active={view === 'history'} onClick={() => setView('history')} />
          
          {/* FAB Add Button */}
          <button 
            onClick={() => setView('add')}
            className="bg-pink-400 text-white p-4 rounded-full shadow-lg shadow-pink-200 transform -translate-y-6 hover:scale-110 transition-transform active:scale-95 flex items-center justify-center border-4 border-white"
          >
            <PlusCircle size={32} strokeWidth={1.5} />
          </button>
          
          <NavButton icon={<Wallet />} label="กระเป๋า" active={view === 'wallets'} onClick={() => setView('wallets')} />
          <NavButton icon={<PieChart />} label="รีพอร์ต" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
        </nav>

      </div>
    </div>
  );
}

// --- Sub Components ---

function NavButton({ icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-pink-500' : 'text-gray-400'}`}>
      {React.cloneElement(icon, { size: 24, strokeWidth: active ? 2.5 : 1.5 })}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function Dashboard({ transactions, wallets, html2canvasLoaded }) {
  // Calculate Summaries
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const monthTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const income = monthTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expense = monthTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = income - expense;

  const totalWalletBalance = wallets.reduce((sum, w) => sum + w.currentBalance, 0);

  // Simple Donut Chart SVG Generation
  const expenseByCategory = monthTxs.filter(t => t.type === 'expense').reduce((acc, t) => {
    acc[t.category.name] = (acc[t.category.name] || 0) + t.amount;
    return acc;
  }, {});

  const exportAsJPEG = async () => {
    if (!html2canvasLoaded) {
      alert('กำลังโหลดระบบ Export กรุณารอสักครู่...');
      return;
    }
    const element = document.getElementById('dashboard-export-area');
    const canvas = await window.html2canvas(element, { scale: 2, backgroundColor: '#ffffff' });
    const image = canvas.toDataURL("image/jpeg", 0.9);
    const link = document.createElement('a');
    link.href = image;
    link.download = `CuteBudget_สรุปเดือน_${currentMonth + 1}.jpg`;
    link.click();
  };

  const exportAsPDF = () => {
    window.print(); // Easiest and cleanest way for mobile/desktop without heavy jsPDF setup
  };

  return (
    <div className="space-y-6 pb-6" id="dashboard-export-area">
      {/* Title Area for Export */}
      <div className="hidden print:block text-center py-4">
        <h2 className="text-2xl font-bold text-pink-500">🐷 CuteBudget สรุปยอดรายเดือน</h2>
        <p>เดือน: {new Date().toLocaleString('th-TH', { month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Main Balance Card */}
      <div className="bg-gradient-to-br from-pink-400 to-rose-300 rounded-3xl p-6 text-white shadow-lg shadow-pink-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10 text-9xl -mt-4 -mr-4 pointer-events-none">🐷</div>
        <h2 className="text-pink-100 text-sm font-medium">ยอดเงินคงเหลือรวม (ทุกกระเป๋า)</h2>
        <p className="text-4xl font-bold mt-1 mb-4 drop-shadow-sm">฿ {totalWalletBalance.toLocaleString()}</p>
        
        <div className="flex justify-between bg-white/20 rounded-2xl p-3 backdrop-blur-sm">
          <div>
            <p className="text-xs text-pink-100">รายรับเดือนนี้</p>
            <p className="text-lg font-bold">+{income.toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-pink-100">รายจ่ายเดือนนี้</p>
            <p className="text-lg font-bold">-{expense.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Wallets Summary */}
      <div>
        <h3 className="text-lg font-bold text-gray-700 mb-3 flex items-center gap-2">
          <Wallet size={20} className="text-blue-400"/> กระเป๋าเงินของคุณ
        </h3>
        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
          {wallets.map(w => (
            <div key={w.id} className={`${w.color} ${w.text} min-w-[140px] rounded-2xl p-4 shadow-sm flex-shrink-0`}>
              <p className="text-sm font-medium opacity-80">{w.name}</p>
              <p className="text-xl font-bold mt-1">฿ {w.currentBalance.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Categories Summary (Only if has expenses) */}
      {Object.keys(expenseByCategory).length > 0 ? (
        <div className="bg-white border border-pink-50 rounded-3xl p-5 shadow-sm">
           <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
            <PieChart size={20} className="text-purple-400"/> สัดส่วนการใช้จ่าย
          </h3>
          <div className="space-y-3">
            {Object.entries(expenseByCategory).sort((a,b) => b[1]-a[1]).map(([name, amount], index) => {
              const percentage = ((amount / expense) * 100).toFixed(0);
              const catConfig = CATEGORIES.expense.find(c => c.name === name);
              return (
                <div key={name} className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${catConfig?.color || 'bg-gray-100'}`}>
                    {catConfig?.icon || '✨'}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm font-medium">
                      <span>{name}</span>
                      <span className="text-gray-500">฿ {amount.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 mt-1">
                      <div className="bg-pink-300 h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="text-center p-6 bg-pink-50/50 rounded-3xl border border-pink-100 text-gray-400">
          <p>ยังไม่มีรายจ่ายในเดือนนี้เลยจ้า 🎉</p>
        </div>
      )}

      {/* Export Action Buttons */}
      <div className="grid grid-cols-2 gap-3 no-print">
        <button 
          onClick={exportAsJPEG}
          className="flex items-center justify-center gap-2 bg-indigo-50 text-indigo-600 font-semibold py-3 rounded-2xl hover:bg-indigo-100 transition-colors"
        >
          <ImageIcon size={20} />
          <span>เซฟรูปภาพ</span>
        </button>
        <button 
          onClick={exportAsPDF}
          className="flex items-center justify-center gap-2 bg-rose-50 text-rose-600 font-semibold py-3 rounded-2xl hover:bg-rose-100 transition-colors"
        >
          <Download size={20} />
          <span>บันทึก PDF</span>
        </button>
      </div>

    </div>
  );
}

function AddTransaction({ onSave, wallets, onCancel }) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [walletId, setWalletId] = useState(wallets[0]?.id);
  const [note, setNote] = useState('');

  const handleTypeChange = (newType) => {
    setType(newType);
    setCategory(CATEGORIES[newType][0]);
  };

  const handleSave = () => {
    if (!amount || isNaN(amount) || amount <= 0) {
      alert('กรุณากรอกจำนวนเงินให้ถูกต้องน้า 🥺');
      return;
    }
    onSave({
      type,
      amount: parseFloat(amount),
      category,
      walletId,
      note
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300 pb-10">
      
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-bold text-gray-800">บันทึกรายการใหม่ ✏️</h2>
        <button onClick={onCancel} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
          <X size={20} />
        </button>
      </div>

      {/* Type Toggle */}
      <div className="flex bg-gray-100 p-1 rounded-2xl">
        <button 
          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${type === 'expense' ? 'bg-white text-rose-500 shadow-sm' : 'text-gray-400'}`}
          onClick={() => handleTypeChange('expense')}
        >
          รายจ่าย
        </button>
        <button 
          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${type === 'income' ? 'bg-white text-green-500 shadow-sm' : 'text-gray-400'}`}
          onClick={() => handleTypeChange('income')}
        >
          รายรับ
        </button>
      </div>

      {/* Amount Input */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-pink-50 flex items-center gap-4">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${type === 'expense' ? 'bg-rose-100 text-rose-500' : 'bg-green-100 text-green-500'}`}>
          ฿
        </div>
        <input 
          type="number" 
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="text-4xl font-bold text-gray-700 w-full outline-none bg-transparent placeholder-gray-200"
          autoFocus
        />
      </div>

      {/* Categories Grid */}
      <div>
        <p className="text-sm font-semibold text-gray-500 mb-3">หมวดหมู่</p>
        <div className="grid grid-cols-4 gap-3">
          {CATEGORIES[type].map(cat => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat)}
              className={`flex flex-col items-center gap-1 p-3 rounded-2xl transition-all ${category.id === cat.id ? 'bg-pink-100 border-2 border-pink-300 scale-105' : 'bg-gray-50 border-2 border-transparent opacity-70 hover:opacity-100'}`}
            >
              <span className="text-2xl">{cat.icon}</span>
              <span className="text-[10px] font-medium text-gray-600 truncate w-full text-center">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Wallet Selection */}
      <div>
        <p className="text-sm font-semibold text-gray-500 mb-3">กระเป๋าเงิน</p>
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {wallets.map(w => (
            <button
              key={w.id}
              onClick={() => setWalletId(w.id)}
              className={`px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all border-2 ${walletId === w.id ? 'border-pink-400 bg-pink-50 text-pink-600' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Details */}
      <div className="space-y-3">
        <div className="relative">
          <input 
            type="text" 
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="บันทึกช่วยจำ (เช่น ซื้อชาไข่มุก)"
            className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-3 px-4 outline-none focus:border-pink-300 focus:bg-white transition-all text-sm"
          />
        </div>
      </div>

      {/* Submit Button */}
      <button 
        onClick={handleSave}
        className="w-full bg-pink-400 hover:bg-pink-500 text-white font-bold py-4 rounded-2xl shadow-lg shadow-pink-200 transition-all active:scale-95 flex justify-center items-center gap-2 mt-4"
      >
        <CheckCircle size={24} />
        บันทึกรายการเลย!
      </button>

    </div>
  );
}

function TransactionHistory({ transactions, wallets }) {
  const [filter, setFilter] = useState('all'); // all, income, expense

  const filtered = transactions.filter(t => filter === 'all' ? true : t.type === filter);

  const getWalletName = (id) => wallets.find(w => w.id === id)?.name || 'ไม่ทราบกระเป๋า';

  return (
    <div className="space-y-4 pb-10">
      <h2 className="text-xl font-bold text-gray-800">ประวัติรายการ 📋</h2>
      
      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['all', 'income', 'expense'].map(f => (
          <button 
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-pink-400 text-white' : 'bg-pink-50 text-pink-600 hover:bg-pink-100'}`}
          >
            {f === 'all' ? 'ทั้งหมด' : f === 'income' ? 'รายรับ' : 'รายจ่าย'}
          </button>
        ))}
      </div>

      <div className="space-y-3 mt-4">
        {filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <p>ยังไม่มีรายการเลย มาเริ่มบันทึกกันเถอะ! 🌟</p>
          </div>
        ) : (
          filtered.map(tx => (
            <div key={tx.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${tx.category.color}`}>
                    {tx.category.icon}
                  </div>
                  <div>
                    <p className="font-bold text-gray-700 leading-tight">
                      {tx.note || tx.category.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md">
                        {getWalletName(tx.walletId)}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">
                      {new Date(tx.date).toLocaleDateString('th-TH', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}
                    </p>
                  </div>
              </div>
              <div className={`font-bold ${tx.type === 'income' ? 'text-green-500' : 'text-gray-700'}`}>
                {tx.type === 'income' ? '+' : '-'}฿{tx.amount.toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function WalletManager({ wallets, setWallets }) {
  // ฟังก์ชันสำหรับการแก้ไข/เพิ่มกระเป๋า (ทำแบบจำลองไว้ให้ก่อนเพื่อให้หน้าตาครบถ้วน)
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">จัดการกระเป๋าเงิน 👛</h2>
      </div>

      <div className="space-y-3">
        {wallets.map(w => (
          <div key={w.id} className={`${w.color} ${w.text} p-5 rounded-3xl shadow-sm flex justify-between items-center bg-opacity-80`}>
            <div>
              <p className="font-bold text-lg">{w.name}</p>
              <p className="text-sm opacity-80 mt-1">ยอดคงเหลือ</p>
            </div>
            <div className="text-2xl font-bold">
              ฿ {w.currentBalance.toLocaleString()}
            </div>
          </div>
        ))}
        
        {/* Add new wallet button (Mock) */}
        <button className="w-full border-2 border-dashed border-pink-300 text-pink-500 bg-pink-50 hover:bg-pink-100 rounded-3xl p-5 font-bold flex items-center justify-center gap-2 transition-colors">
          <PlusCircle size={20} /> เพิ่มกระเป๋าใบใหม่
        </button>
      </div>
    </div>
  );
}