
import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Shield, LayoutDashboard, Users, UserRound, ClipboardList,
  LogOut, Plus, Search, Menu, X, Clock, Building2
} from 'lucide-react';

const SUPABASE_URL = 'https://nwogzwsaimhjtawbwngt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fe-WayYFIDHypzH-pDN36Q_UnyzsIRA';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const grades = ['Directeur', 'Directeur adjoint', 'Surveillant', 'Recrue'];
const statuts = [
  'En attente de transfert',
  'Transfert arrivé pénitencier',
  'En détention'
];

export default function App() {
  const [rio, setRio] = useState('');
  const [agent, setAgent] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [detenus, setDetenus] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  async function connexion(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error } = await supabase.rpc('verifier_rio', {
      code_rio: rio.trim()
    });

    if (error || !data?.length) {
      setError('RIO incorrect ou agent inactif.');
      setLoading(false);
      return;
    }

    setAgent(data[0]);
    await chargerDonnees();
    setLoading(false);
  }

  async function chargerDonnees() {
    const [d, a] = await Promise.all([
      supabase.from('detenus').select('*').order('created_at', { ascending: false }),
      supabase.from('agents').select('*').order('nom')
    ]);
    if (!d.error) setDetenus(d.data || []);
    if (!a.error) setAgents(a.data || []);
  }

  function deconnexion() {
    setAgent(null);
    setRio('');
    setPage('dashboard');
  }

  const navigation = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'detenus', label: 'Registre des détenus', icon: Users },
    { id: 'agents', label: 'Registre des agents', icon: UserRound },
    { id: 'historique', label: 'Historique', icon: ClipboardList }
  ];

  if (!agent) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={connexion}>
          <div className="brand-icon"><Shield size={34} /></div>
          <p className="eyebrow">PORTAIL PROFESSIONNEL RP</p>
          <h1>Administration<br />pénitentiaire</h1>
          <p className="muted">Connectez-vous avec votre identifiant RIO.</p>
          <label>Identifiant RIO</label>
          <input
            value={rio}
            onChange={e => setRio(e.target.value)}
            placeholder="Votre RIO"
            required
          />
          {error && <p className="error">{error}</p>}
          <button disabled={loading}>
            {loading ? 'Connexion...' : 'Accéder au portail'}
          </button>
          <small>Plateforme de gestion — Serveur RP</small>
        </form>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="side-brand"><Shield /> <span>ADMINISTRATION<br />PÉNITENTIAIRE</span></div>
        <p className="nav-caption">ESPACE DE TRAVAIL</p>
        {navigation.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => { setPage(item.id); setMenuOpen(false); }}
            >
              <Icon size={18} /> {item.label}
            </button>
          );
        })}
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{agent.prenom?.[0]}{agent.nom?.[0]}</div>
            <div><strong>{agent.prenom} {agent.nom}</strong><small>{agent.grade}</small></div>
          </div>
          <button className="nav-item" onClick={deconnexion}><LogOut size={18} /> Déconnexion</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}><Menu /></button>
          <span>ADMINISTRATION / {page.toUpperCase()}</span>
          <span className="online">● Système RP</span>
        </header>

        {page === 'dashboard' && (
          <>
            <section className="welcome">
              <div><p className="eyebrow">CENTRE DE CONTRÔLE</p><h1>Tableau de bord</h1><p>Bienvenue, {agent.prenom}.</p></div>
              <div className="date-label"><Clock size={17} /> Administration RP</div>
            </section>
            <section className="stats">
              <article><Users /><span>Détenus enregistrés</span><strong>{detenus.length}</strong></article>
              <article><UserRound /><span>Agents enregistrés</span><strong>{agents.length}</strong></article>
              <article><Building2 /><span>En détention</span><strong>{detenus.filter(d => d.statut === 'En détention').length}</strong></article>
            </section>
            <section className="panel"><h2>Derniers détenus enregistrés</h2>
              {detenus.length ? detenus.slice(0, 5).map(d => <div className="list-row" key={d.id}><strong>{d.prenom} {d.nom}</strong><span>{d.statut}</span></div>) : <p className="muted">Aucun détenu enregistré.</p>}
            </section>
          </>
        )}

        {page === 'detenus' && (
          <section className="panel"><div className="panel-heading"><h1>Registre des détenus</h1><button onClick={() => alert('Formulaire à ajouter à la prochaine étape.') }><Plus size={17}/> Nouveau détenu</button></div>
            {detenus.map(d => <div className="list-row" key={d.id}><strong>{d.prenom} {d.nom}</strong><span>{d.statut}</span></div>)}
            {!detenus.length && <p className="muted">Aucun détenu enregistré.</p>}
          </section>
        )}

        {page === 'agents' && (
          <section className="panel"><h1>Registre des agents</h1>
            {agents.map(a => <div className="list-row" key={a.id}><strong>{a.prenom} {a.nom}</strong><span>{a.grade} — {a.statut}</span></div>)}
          </section>
        )}

        {page === 'historique' && (
          <section className="panel"><h1>Historique</h1><p className="muted">La consultation de l'historique sera activée après la configuration des droits.</p></section>
        )}
      </main>
    </div>
  );
}
