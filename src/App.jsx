
import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Shield, LayoutDashboard, Users, UserRound, ClipboardList,
  LogOut, Plus, Menu, Clock, Building2, X
} from 'lucide-react';

const supabase = createClient(
  'https://nwogzwsaimhjtawbwngt.supabase.co',
  'sb_publishable_fe-WayYFIDHypzH-pDN36Q_UnyzsIRA'
);

const statuts = [
  'En attente de transfert',
  'Transfert arrivé pénitencier',
  'En détention'
];

const initialForm = {
  nom: '',
  prenom: '',
  date_naissance: '',
  id_partie: '',
  id_definitif: '',
  statut: statuts[0],
  service_transfert: '',
  lieu_recuperation: '',
  statut_judiciaire: 'En attente de jugement',
  duree_peine: '',
  liberation_prevue: '',
  observations: ''
};

export default function App() {
  const [rio, setRio] = useState('');
  const [agent, setAgent] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [detenus, setDetenus] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(initialForm);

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

  async function enregistrerDetenu(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const donnees = {
      ...form,
      date_naissance: form.date_naissance || null,
      liberation_prevue: form.liberation_prevue
        ? new Date(form.liberation_prevue).toISOString()
        : null
    };

    const { error } = await supabase
      .from('detenus')
      .insert([donnees]);

    if (error) {
      setMessage(`Erreur : ${error.message}`);
      setLoading(false);
      return;
    }

    setMessage('Fiche détenu enregistrée avec succès.');
    setForm(initialForm);
    setFormOpen(false);
    await chargerDonnees();
    setLoading(false);
  }

  function deconnexion() {
    setAgent(null);
    setRio('');
    setPage('dashboard');
  }

  function champ(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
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
          <input value={rio} onChange={e => setRio(e.target.value)}
            placeholder="Votre RIO" required />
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
        <div className="side-brand">
          <Shield /> <span>ADMINISTRATION<br />PÉNITENTIAIRE</span>
        </div>
        <p className="nav-caption">ESPACE DE TRAVAIL</p>
        {navigation.map(item => {
          const Icon = item.icon;
          return (
            <button key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => { setPage(item.id); setMenuOpen(false); }}>
              <Icon size={18} /> {item.label}
            </button>
          );
        })}
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{agent.prenom?.[0]}{agent.nom?.[0]}</div>
            <div><strong>{agent.prenom} {agent.nom}</strong>
              <small>{agent.grade}</small></div>
          </div>
          <button className="nav-item" onClick={deconnexion}>
            <LogOut size={18} /> Déconnexion
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu />
          </button>
          <span>ADMINISTRATION / {page.toUpperCase()}</span>
          <span className="online">● Système RP</span>
        </header>

        {page === 'dashboard' && (
          <>
            <section className="welcome">
              <div>
                <p className="eyebrow">CENTRE DE CONTRÔLE</p>
                <h1>Tableau de bord</h1>
                <p>Bienvenue, {agent.prenom}.</p>
              </div>
              <div className="date-label"><Clock size={17} /> Administration RP</div>
            </section>
            <section className="stats">
              <article><Users /><span>Détenus enregistrés</span><strong>{detenus.length}</strong></article>
              <article><UserRound /><span>Agents enregistrés</span><strong>{agents.length}</strong></article>
              <article><Building2 /><span>En détention</span>
                <strong>{detenus.filter(d => d.statut === 'En détention').length}</strong>
              </article>
            </section>
            <section className="panel">
              <h2>Derniers détenus enregistrés</h2>
              {detenus.length ? detenus.slice(0, 5).map(d => (
                <div className="list-row" key={d.id}>
                  <strong>{d.prenom} {d.nom}</strong><span>{d.statut}</span>
                </div>
              )) : <p className="muted">Aucun détenu enregistré.</p>}
            </section>
          </>
        )}

        {page === 'detenus' && (
          <section className="panel">
            <div className="panel-heading">
              <h1>Registre des détenus</h1>
              <button onClick={() => { setMessage(''); setFormOpen(true); }}>
                <Plus size={17} /> Nouveau détenu
              </button>
            </div>

            {message && <p>{message}</p>}

            {detenus.map(d => (
              <div className="list-row" key={d.id}>
                <strong>{d.prenom} {d.nom}</strong>
                <span>{d.statut}</span>
              </div>
            ))}

            {!detenus.length && <p className="muted">Aucun détenu enregistré.</p>}

            {formOpen && (
              <div className="detenu-form">
                <div className="panel-heading">
                  <h2>Nouvelle fiche détenu</h2>
                  <button type="button" onClick={() => setFormOpen(false)}>
                    <X size={17} /> Fermer
                  </button>
                </div>

                <form onSubmit={enregistrerDetenu}>
                  <label>Nom</label>
                  <input name="nom" value={form.nom} onChange={champ} required />

                  <label>Prénom</label>
                  <input name="prenom" value={form.prenom} onChange={champ} required />

                  <label>Date de naissance</label>
                  <input type="date" name="date_naissance"
                    value={form.date_naissance} onChange={champ} />

                  <label>ID partie</label>
                  <input name="id_partie" value={form.id_partie} onChange={champ} />

                  <label>ID définitif du joueur</label>
                  <input name="id_definitif" value={form.id_definitif} onChange={champ} />

                  <label>Statut</label>
                  <select name="statut" value={form.statut} onChange={champ}>
                    {statuts.map(s => <option key={s}>{s}</option>)}
                  </select>

                  <label>Service de transfert</label>
                  <select name="service_transfert" value={form.service_transfert} onChange={champ}>
                    <option value="">Sélectionner</option>
                    <option>Police nationale</option>
                    <option>Gendarmerie nationale</option>
                    <option>ERIS</option>
                    <option>Administration pénitentiaire</option>
                  </select>

                  <label>Lieu de récupération</label>
                  <select name="lieu_recuperation" value={form.lieu_recuperation} onChange={champ}>
                    <option value="">Sélectionner</option>
                    <option>Commissariat de police</option>
                    <option>Gendarmerie</option>
                  </select>

                  <label>Situation judiciaire</label>
                  <select name="statut_judiciaire" value={form.statut_judiciaire} onChange={champ}>
                    <option>En attente de jugement</option>
                    <option>Jugement effectué</option>
                    <option>Condamné</option>
                  </select>

                  <label>Durée de peine</label>
                  <input name="duree_peine" value={form.duree_peine}
                    onChange={champ} placeholder="Ex : 10 jours" />

                  <label>Date et heure de libération prévue</label>
                  <input type="datetime-local" name="liberation_prevue"
                    value={form.liberation_prevue} onChange={champ} />

                  <label>Observations</label>
                  <textarea name="observations" rows="4"
                    value={form.observations} onChange={champ} />

                  <button type="submit" disabled={loading}>
                    {loading ? 'Enregistrement...' : 'Enregistrer le détenu'}
                  </button>
                  <button type="button" onClick={() => setFormOpen(false)}>
                    Annuler
                  </button>
                </form>
              </div>
            )}
          </section>
        )}

        {page === 'agents' && (
          <section className="panel">
            <h1>Registre des agents</h1>
            {agents.map(a => (
              <div className="list-row" key={a.id}>
                <strong>{a.prenom} {a.nom}</strong>
                <span>{a.grade} — {a.statut}</span>
              </div>
            ))}
          </section>
        )}

        {page === 'historique' && (
          <section className="panel">
            <h1>Historique</h1>
            <p className="muted">La consultation sera configurée ensuite.</p>
          </section>
        )}
      </main>
    </div>
  );
}
