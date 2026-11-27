
import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Wallet, TrendingUp, TrendingDown, Calculator, LogOut,
  Plus, Trash2, Eye, EyeOff, Lock, Mail, LayoutDashboard,
  ArrowUpCircle, ArrowDownCircle, RefreshCw
} from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

const money = value => Number(value || 0).toLocaleString('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [tab, setTab] = useState('dashboard');
  const [type, setType] = useState('receita');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Outros');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [capital, setCapital] = useState('1000');
  const [rate, setRate] = useState('2');
  const [months, setMonths] = useState('12');
  const [interestType, setInterestType] = useState('compostos');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadTransactions();
    else setTransactions([]);
  }, [session]);

  async function loadTransactions() {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false });

    if (error) setMessage(error.message);
    else setTransactions(data || []);
  }

  async function login(event) {
    event.preventDefault();
    setMessage('');

    if (!supabase) {
      setMessage('Configuração do Supabase ainda não concluída.');
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email, password
    });

    if (error) setMessage(error.message);
  }

  async function sendRecovery(event) {
    event.preventDefault();
    setMessage('');

    if (!supabase) return;

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });

    setMessage(error
      ? error.message
      : 'Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.'
    );
  }

  async function addTransaction(event) {
    event.preventDefault();

    if (!description.trim() || Number(amount) <= 0) {
      setMessage('Informe uma descrição e um valor válido.');
      return;
    }

    const { error } = await supabase.from('transactions').insert({
      user_id: session.user.id,
      type,
      description: description.trim(),
      category,
      amount: Number(amount),
      transaction_date: date
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setDescription('');
    setAmount('');
    setMessage('Movimentação cadastrada!');
    loadTransactions();
    setTab('dashboard');
  }

  async function deleteTransaction(id) {
    if (!window.confirm('Deseja excluir esta movimentação?')) return;

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) setMessage(error.message);
    else loadTransactions();
  }

  async function logout() {
    await supabase?.auth.signOut();
  }

  const income = useMemo(
    () => transactions.filter(t => t.type === 'receita')
      .reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions]
  );

  const expenses = useMemo(
    () => transactions.filter(t => t.type === 'despesa')
      .reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions]
  );

  const balance = income - expenses;
  const principal = Math.max(0, Number(capital) || 0);
  const monthlyRate = Math.max(0, Number(rate) || 0) / 100;
  const period = Math.max(0, Number(months) || 0);
  const finalAmount = interestType === 'simples'
    ? principal * (1 + monthlyRate * period)
    : principal * Math.pow(1 + monthlyRate, period);

  if (loading) {
    return <div className="center">Carregando Financeiro Francyel...</div>;
  }

  if (!supabase) {
    return (
      <div className="login-page">
        <div className="login-card">
          <Wallet size={42} />
          <h1>Financeiro Francyel</h1>
          <p>Configuração do Supabase pendente.</p>
          <p>Configure as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY na hospedagem.</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={recovery ? sendRecovery : login}>
          <div className="brand-icon"><Wallet size={34} /></div>
          <h1>Financeiro Francyel</h1>
          <p>Gestão inteligente do seu dinheiro</p>

          <label>E-mail</label>
          <div className="input-wrap">
            <Mail size={18} />
            <input
              type="email"
              required
              placeholder="Seu e-mail"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          {!recovery && (
            <>
              <label>Senha</label>
              <div className="input-wrap">
                <Lock size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Sua senha"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button type="button" className="icon-button"
                  onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </>
          )}

          {message && <div className="notice">{message}</div>}

          <button className="primary full" type="submit">
            {recovery ? 'Enviar recuperação' : 'Entrar'}
          </button>

          <button type="button" className="text-button"
            onClick={() => { setRecovery(!recovery); setMessage(''); }}>
            {recovery ? 'Voltar ao login' : 'Esqueci minha senha'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Wallet size={27} />
          <span>Financeiro<br />Francyel</span>
        </div>

        <nav>
          <button className={tab === 'dashboard' ? 'active' : ''}
            onClick={() => setTab('dashboard')}>
            <LayoutDashboard size={19} /> Visão geral
          </button>
          <button className={tab === 'transactions' ? 'active' : ''}
            onClick={() => setTab('transactions')}>
            <ArrowUpCircle size={19} /> Movimentações
          </button>
          <button className={tab === 'add' ? 'active' : ''}
            onClick={() => setTab('add')}>
            <Plus size={19} /> Nova movimentação
          </button>
          <button className={tab === 'calculator' ? 'active' : ''}
            onClick={() => setTab('calculator')}>
            <Calculator size={19} /> Calculadora de juros
          </button>
        </nav>

        <button className="logout" onClick={logout}>
          <LogOut size={18} /> Sair da conta
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="muted">Bem-vindo(a)</span>
            <h2>Olá, Francyel!</h2>
          </div>
          <button className="refresh" onClick={loadTransactions}>
            <RefreshCw size={18} /> Atualizar
          </button>
        </header>

        {message && <div className="notice">{message}
          <button onClick={() => setMessage('')}>×</button>
        </div>}

        {tab === 'dashboard' && (
          <>
            <div className="welcome-card">
              <span>SEU SALDO ATUAL</span>
              <h1>{money(balance)}</h1>
              <p>Resumo das suas movimentações cadastradas</p>
            </div>

            <div className="summary-grid">
              <div className="summary-card">
                <TrendingUp className="green" />
                <span>Receitas</span>
                <h2>{money(income)}</h2>
              </div>
              <div className="summary-card">
                <TrendingDown className="red" />
                <span>Despesas</span>
                <h2>{money(expenses)}</h2>
              </div>
            </div>

            <section className="panel">
              <div className="section-heading">
                <h3>Últimas movimentações</h3>
                <button className="text-button"
                  onClick={() => setTab('transactions')}>Ver todas</button>
              </div>
              <TransactionList
                transactions={transactions.slice(0, 5)}
                onDelete={deleteTransaction}
              />
            </section>
          </>
        )}

        {tab === 'transactions' && (
          <section className="panel">
            <h2>Movimentações</h2>
            <TransactionList transactions={transactions}
              onDelete={deleteTransaction} />
          </section>
        )}

        {tab === 'add' && (
          <section className="panel form-panel">
            <h2>Nova movimentação</h2>
            <form onSubmit={addTransaction}>
              <label>Tipo</label>
              <div className="type-switch">
                <button type="button"
                  className={type === 'receita' ? 'selected income' : ''}
                  onClick={() => setType('receita')}>Receita</button>
                <button type="button"
                  className={type === 'despesa' ? 'selected expense' : ''}
                  onClick={() => setType('despesa')}>Despesa</button>
              </div>
              <label>Descrição</label>
              <input required value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Ex.: Salário, mercado..." />
              <label>Categoria</label>
              <select value={category}
                onChange={e => setCategory(e.target.value)}>
                {['Outros', 'Salário', 'Alimentação', 'Moradia',
                  'Transporte', 'Saúde', 'Educação', 'Lazer',
                  'Investimentos', 'Contas'].map(c =>
                  <option key={c}>{c}</option>)}
              </select>
              <label>Valor (R$)</label>
              <input required type="number" min="0.01" step="0.01"
                value={amount} onChange={e => setAmount(e.target.value)}
                placeholder="0,00" />
              <label>Data</label>
              <input type="date" required value={date}
                onChange={e => setDate(e.target.value)} />
              <button className="primary full">Salvar movimentação</button>
            </form>
          </section>
        )}

        {tab === 'calculator' && (
          <section className="panel form-panel">
            <h2><Calculator size={24} /> Calculadora de juros</h2>
            <p className="muted">Simule juros simples ou compostos.</p>
            <label>Capital inicial (R$)</label>
            <input type="number" min="0" value={capital}
              onChange={e => setCapital(e.target.value)} />
            <label>Taxa mensal (%)</label>
            <input type="number" min="0" step="0.01" value={rate}
              onChange={e => setRate(e.target.value)} />
            <label>Período (meses)</label>
            <input type="number" min="0" value={months}
              onChange={e => setMonths(e.target.value)} />
            <label>Modalidade</label>
            <select value={interestType}
              onChange={e => setInterestType(e.target.value)}>
              <option value="simples">Juros simples</option>
              <option value="compostos">Juros compostos</option>
            </select>
            <div className="result-box">
              <span>Montante final</span>
              <h1>{money(finalAmount)}</h1>
              <p>Juros acumulados: {money(finalAmount - principal)}</p>
            </div>
          </section>
        )}

        <footer>Financeiro Francyel © {new Date().getFullYear()}</footer>
      </main>
    </div>
  );
}

function TransactionList({ transactions, onDelete }) {
  if (!transactions.length) {
    return <div className="empty">Nenhuma movimentação cadastrada.</div>;
  }

  return (
    <div className="transaction-list">
      {transactions.map(t => (
        <div className="transaction" key={t.id}>
          <div className="transaction-icon">
            {t.type === 'receita'
              ? <ArrowUpCircle className="green" />
              : <ArrowDownCircle className="red" />}
          </div>
          <div className="transaction-info">
            <strong>{t.description}</strong>
            <small>{t.category} · {new Date(t.transaction_date + 'T12:00:00').toLocaleDateString('pt-BR')}</small>
          </div>
          <strong className={t.type === 'receita' ? 'green' : 'red'}>
            {t.type === 'receita' ? '+' : '-'}{money(t.amount)}
          </strong>
          <button className="delete-button"
            onClick={() => onDelete(t.id)} title="Excluir">
            <Trash2 size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}
