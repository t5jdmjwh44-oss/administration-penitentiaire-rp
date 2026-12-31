import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Shield, LayoutDashboard, Users, UserRound, ClipboardList, LogOut,
  Plus, Menu, Clock, Building2, X, Pencil, Truck, Archive, RotateCcw, Trash2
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

const initialExtraction = {
  detenu_id: '',
  destination: 'Hôpital',
  date_extraction: '',
  agent_responsable: '',
  observations: ''
};

const toLocalDateTime = value => {
  if (!value) return '';
  const d = new Date(value);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

export default function App() {
  const [rio, setRio] = useState('');
  const [agent, setAgent] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [page, setPage] = useState('dashboard');
  const [detenus, setDetenus] = useState([]);
  const [archives, setArchives] = useState([]);
  const [agents, setAgents] = useState([]);
  const [extractions, setExtractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDetenu, setEditingDetenu] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [extractionOpen, setExtractionOpen] = useState(false);
  const [extractionForm, setExtractionForm] = useState(initialExtraction);
  const [editingAgent, setEditingAgent] = useState(null);
  const [agentForm, setAgentForm] = useState({
    grade: '',
    statut: ''
  });
  const [agentCreateOpen, setAgentCreateOpen] = useState(false);
  const [newAgent, setNewAgent] = useState({
    nom: '',
    prenom: '',
    rio: '',
    grade: 'Recrue',
    statut: 'En fonction'
  });

  async function chargerDonnees() {
    const [d, a, x] = await Promise.all([
      supabase.from('detenus').select('*').order('created_at', { ascending: false }),
      supabase.from('agents').select('*').order('nom'),
      supabase.from('extractions').select('*').order('date_extraction', { ascending: false })
    ]);

    if (d.error) {
      setMessage(`Lecture détenus : ${d.error.message}`);
    } else {
      const toutesLesFiches = d.data || [];
      setDetenus(toutesLesFiches.filter(item => item.archive !== true));
      setArchives(toutesLesFiches.filter(item => item.archive === true));
    }

    if (a.error) setMessage(`Lecture agents : ${a.error.message}`);
    else setAgents(a.data || []);

    if (!x.error) {
      setExtractions(x.data || []);
    } else if (x.error.code !== '42P01') {
      setMessage(`Lecture extractions : ${x.error.message}`);
    }
  }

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

  async function verifierAdmin() {
    const code = window.prompt('Code administrateur :');
    if (!code) return false;

    const { data, error } = await supabase.rpc('verifier_admin', {
      code_rio: rio.trim(),
      code_secret: code
    });

    if (error || data !== true) {
      setMessage('Code administrateur incorrect ou accès refusé.');
      return false;
    }

    setAdminCode(code);
    setIsAdmin(true);
    return true;
  }

  async function enregistrerDetenu(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const donnees = {
      nom: form.nom,
      prenom: form.prenom,
      date_naissance: form.date_naissance || null,
      id_partie: form.id_partie || null,
      id_definitif: form.id_definitif || null,
      statut: form.statut,
      service_transfert: form.service_transfert || null,
      lieu_recuperation: form.lieu_recuperation || null,
      statut_judiciaire: form.statut_judiciaire,
      duree_peine: form.duree_peine || null,
      liberation_prevue: form.liberation_prevue
        ? new Date(form.liberation_prevue).toISOString()
        : null,
      observations: form.observations || null
    };

    const request = editingDetenu
      ? supabase.from('detenus').update(donnees).eq('id', editingDetenu.id)
      : supabase.from('detenus').insert([donnees]);

    const { error } = await request;

    if (error) {
      setMessage(`Erreur : ${error.message}`);
      setLoading(false);
      return;
    }

    setMessage(
      editingDetenu
        ? 'Fiche détenu modifiée.'
        : 'Fiche détenu enregistrée.'
    );

    setForm(initialForm);
    setEditingDetenu(null);
    setFormOpen(false);
    await chargerDonnees();
    setLoading(false);
  }

  function ouvrirModificationDetenu(d) {
    setEditingDetenu(d);

    setForm({
      ...initialForm,
      nom: d.nom || '',
      prenom: d.prenom || '',
      date_naissance: d.date_naissance || '',
      id_partie: d.id_partie || '',
      id_definitif: d.id_definitif || '',
      statut: d.statut || statuts[0],
      service_transfert: d.service_transfert || '',
      lieu_recuperation: d.lieu_recuperation || '',
      statut_judiciaire: d.statut_judiciaire || 'En attente de jugement',
      duree_peine: d.duree_peine || '',
      liberation_prevue: toLocalDateTime(d.liberation_prevue),
      observations: d.observations || ''
    });

    setFormOpen(true);
    setMessage('');
  }

  async function archiverDetenu(d) {
    const motif = window.prompt(
      `Motif d'archivage pour ${d.prenom} ${d.nom} :`,
      'Fin de peine'
    );

    if (motif === null) return;

    if (!motif.trim()) {
      setMessage('Veuillez indiquer un motif d’archivage.');
      return;
    }

    const confirmer = window.confirm(
      `Archiver définitivement la fiche de ${d.prenom} ${d.nom} ?\n\nLa fiche et ses extractions seront conservées dans les archives.`
    );

    if (!confirmer) return;

    setLoading(true);
    setMessage('');

    const { error } = await supabase
      .from('detenus')
      .update({
        archive: true,
        date_archivage: new Date().toISOString(),
                motif_archivage: motif.trim()
      })
      .eq('id', d.id);

    if (error) {
      setMessage(`Erreur lors de l’archivage : ${error.message}`);
    } else {
      setMessage(`La fiche de ${d.prenom} ${d.nom} a été archivée.`);
      setFormOpen(false);
      await chargerDonnees();
    }

    setLoading(false);
  }

  async function restaurerDetenu(d) {
    const confirmer = window.confirm(
      `Restaurer ${d.prenom} ${d.nom} dans le registre des détenus actifs ?`
    );

    if (!confirmer) return;

    setLoading(true);
    setMessage('');

    const { error } = await supabase
      .from('detenus')
      .update({
        archive: false,
        date_archivage: null,
        motif_archivage: null
      })
      .eq('id', d.id);

    if (error) {
      setMessage(`Erreur lors de la restauration : ${error.message}`);
    } else {
      setMessage(`La fiche de ${d.prenom} ${d.nom} a été restaurée.`);
      await chargerDonnees();
    }

    setLoading(false);
  }

  async function enregistrerExtraction(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const donnees = {
      ...extractionForm,
      detenu_id: Number(extractionForm.detenu_id),
      date_extraction: new Date(
        extractionForm.date_extraction
      ).toISOString(),
      agent_responsable:
        extractionForm.agent_responsable ||
        `${agent.prenom} ${agent.nom}`
    };

    const { error } = await supabase
      .from('extractions')
      .insert([donnees]);

    if (error) {
      setMessage(`Erreur : ${error.message}`);
      setLoading(false);
      return;
    }

    setMessage('Extraction enregistrée.');
    setExtractionForm(initialExtraction);
    setExtractionOpen(false);
    await chargerDonnees();
    setLoading(false);
  }

  async function notifierRetour(extractionId) {
    const confirmer = window.confirm(
      'Confirmer le retour du détenu au pénitencier ?'
    );

    if (!confirmer) return;

    setLoading(true);
    setMessage('');

    const { error } = await supabase
      .from('extractions')
      .update({
        retour_effectue: true,
        date_retour: new Date().toISOString()
      })
      .eq('id', extractionId);

    if (error) {
      setMessage(`Erreur lors de la notification du retour : ${error.message}`);
    } else {
      setMessage('Retour du détenu enregistré avec succès.');
      await chargerDonnees();
    }

    setLoading(false);
  }

  async function enregistrerAgent(e) {
    e.preventDefault();

    if (!isAdmin) {
      setMessage('Accès administrateur requis.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.rpc('modifier_agent_admin', {
      code_rio: rio.trim(),
      code_secret: adminCode,
      agent_cible_id: editingAgent.id,
      nouveau_grade: agentForm.grade,
      nouveau_statut: agentForm.statut
    });

    if (error) {
      setMessage(`Erreur : ${error.message}`);
    } else {
      setMessage('Agent modifié.');
      setEditingAgent(null);
      await chargerDonnees();
    }

    setLoading(false);
  }

  async function ajouterAgent(e) {
    e.preventDefault();

    if (!isAdmin) {
      setMessage('Accès administrateur requis.');
      return;
    }

    setLoading(true);
    setMessage('');

    const { error } = await supabase.rpc('ajouter_agent_admin', {
      code_rio: rio.trim(),
      code_secret: adminCode,
      nouveau_nom: newAgent.nom.trim(),
      nouveau_prenom: newAgent.prenom.trim(),
      nouveau_rio: newAgent.rio.trim(),
      nouveau_grade: newAgent.grade,
      nouveau_statut: newAgent.statut
    });

    if (error) {
      setMessage(`Erreur lors de l'ajout : ${error.message}`);
    } else {
      setMessage('Nouvel agent ajouté.');
      setNewAgent({
        nom: '',
        prenom: '',
        rio: '',
        grade: 'Recrue',
        statut: 'En fonction'
      });
      setAgentCreateOpen(false);
      await chargerDonnees();
    }

    setLoading(false);
  }

  async function supprimerAgent(a) {
    if (!isAdmin) {
      setMessage('Accès administrateur requis.');
      return;
    }

    if (!window.confirm(`Supprimer définitivement ${a.prenom} ${a.nom} ?`)) {
      return;
    }

    setLoading(true);
    setMessage('');

    const { error } = await supabase.rpc('supprimer_agent_admin', {
      code_rio: rio.trim(),
      code_secret: adminCode,
      agent_cible_id: a.id
    });

    if (error) {
      setMessage(`Erreur lors de la suppression : ${error.message}`);
    } else {
      setMessage('Agent supprimé.');
      if (editingAgent?.id === a.id) setEditingAgent(null);
      await chargerDonnees();
    }

    setLoading(false);
  }

  function deconnexion() {
    setAgent(null);
    setRio('');
    setIsAdmin(false);
    setAdminCode('');
    setPage('dashboard');
  }

  function champ(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  const navigation = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'detenus', label: 'Registre des détenus', icon: Users },
    { id: 'archives', label: 'Archives des détenus', icon: Archive },
    { id: 'extractions', label: 'Extractions', icon: Truck },
    { id: 'agents', label: 'Registre des agents', icon: UserRound },
    { id: 'historique', label: 'Historique', icon: ClipboardList }
  ];

  if (!agent) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={connexion}>
          <div className="brand-icon">
            <Shield size={34} />
          </div>

          <p className="eyebrow">PORTAIL PROFESSIONNEL RP</p>
          <h1>Administration<br />pénitentiaire</h1>
          <p className="muted">
            Connectez-vous avec votre identifiant RIO.
          </p>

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
        <div className="side-brand">
          <Shield />
          <span>ADMINISTRATION<br />PÉNITENTIAIRE</span>
        </div>

        <p className="nav-caption">ESPACE DE TRAVAIL</p>

        {navigation.map(item => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setPage(item.id);
                setMenuOpen(false);
                setMessage('');
              }}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">
              {agent.prenom?.[0]}{agent.nom?.[0]}
            </div>

            <div>
              <strong>{agent.prenom} {agent.nom}</strong>
              <small>
                {agent.grade}{isAdmin ? ' — Administrateur' : ''}
              </small>
            </div>
          </div>

          <button className="nav-item" onClick={deconnexion}>
            <LogOut size={18} />
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu />
          </button>

          <span>ADMINISTRATION / {page.toUpperCase()}</span>
          <span className="online">● Système RP</span>
        </header>

        {message && (
          <section className="panel">
            <p>{message}</p>
          </section>
        )}

        {page === 'dashboard' && (
          <>
            <section className="welcome">
              <div>
                <p className="eyebrow">CENTRE DE CONTRÔLE</p>
                <h1>Tableau de bord</h1>
                <p>Bienvenue, {agent.prenom}.</p>
              </div>

              <div className="date-label">
                <Clock size={17} />
                Administration RP
              </div>
            </section>

            <section className="stats">
              <article>
                <Users />
                <span>Détenus enregistrés</span>
                <strong>{detenus.length}</strong>
              </article>

              <article>
                <UserRound />
                <span>Agents enregistrés</span>
                <strong>{agents.length}</strong>
              </article>

              <article>
                <Building2 />
                <span>En détention</span>
                <strong>
                  {detenus.filter(d => d.statut === 'En détention').length}
                </strong>
              </article>

              <article>
                <Truck />
                <span>Extractions</span>
                <strong>{extractions.length}</strong>
              </article>
            </section>

            <section className="panel">
              <h2>Derniers détenus enregistrés</h2>

              {detenus.length ? (
                detenus.slice(0, 5).map(d => (
                  <div className="list-row" key={d.id}>
                    <strong>{d.prenom} {d.nom}</strong>
                    <span>{d.statut}</span>
                  </div>
                ))
              ) : (
                <p className="muted">Aucun détenu enregistré.</p>
              )}
            </section>
          </>
        )}

        {page === 'detenus' && (
          <section className="panel">
            <div className="panel-heading">
              <h1>Registre des détenus</h1>

              <button
                onClick={() => {
                  setEditingDetenu(null);
                  setForm(initialForm);
                  setFormOpen(true);
                }}
              >
                <Plus size={17} />
                Nouveau détenu
              </button>
            </div>

            {detenus.map(d => (
              <div className="list-row" key={d.id}>
                <div>
                  <strong>{d.prenom} {d.nom}</strong>
                  <small>{d.id_definitif || 'Sans ID définitif'}</small>
                </div>

                <span>{d.statut}</span>

                <button
                  type="button"
                  onClick={() => ouvrirModificationDetenu(d)}
                >
                  <Pencil size={16} />
                  Modifier
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => archiverDetenu(d)}
                >
                  <Archive size={16} />
                  Archiver
                </button>
              </div>
            ))}

            {!detenus.length && (
              <p className="muted">Aucun détenu enregistré.</p>
            )}

            {formOpen && (
              <div className="detenu-form">
                <div className="panel-heading">
                  <h2>
                    {editingDetenu
                      ? 'Modifier la fiche détenu'
                      : 'Nouvelle fiche détenu'}
                  </h2>

                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                  >
                    <X size={17} />
                    Fermer
                  </button>
                </div>

                <form onSubmit={enregistrerDetenu}>
                  <label>Nom</label>
                  <input name="nom" value={form.nom} onChange={champ} required />

                  <label>Prénom</label>
                  <input name="prenom" value={form.prenom} onChange={champ} required />

                  <label>Date de naissance</label>
                  <input
                    type="date"
                    name="date_naissance"
                    value={form.date_naissance || ''}
                    onChange={champ}
                  />

                  <label>ID partie</label>
                  <input
                    name="id_partie"
                    value={form.id_partie || ''}
                    onChange={champ}
                  />

                  <label>ID définitif du joueur</label>
                  <input
                    name="id_definitif"
                    value={form.id_definitif || ''}
                    onChange={champ}
                  />
                                    <label>Statut</label>
                  <select name="statut" value={form.statut} onChange={champ}>
                    {statuts.map(s => <option key={s}>{s}</option>)}
                  </select>

                  <label>Service de transfert</label>
                  <select
                    name="service_transfert"
                    value={form.service_transfert || ''}
                    onChange={champ}
                  >
                    <option value="">Sélectionner</option>
                    <option>Police nationale</option>
                    <option>Gendarmerie nationale</option>
                    <option>ERIS</option>
                    <option>Administration pénitentiaire</option>
                  </select>

                  <label>Lieu de récupération</label>
                  <select
                    name="lieu_recuperation"
                    value={form.lieu_recuperation || ''}
                    onChange={champ}
                  >
                    <option value="">Sélectionner</option>
                    <option>Commissariat de police</option>
                    <option>Gendarmerie</option>
                  </select>

                  <label>Situation judiciaire</label>
                  <select
                    name="statut_judiciaire"
                    value={form.statut_judiciaire || 'En attente de jugement'}
                    onChange={champ}
                  >
                    <option>En attente de jugement</option>
                    <option>Jugement effectué</option>
                    <option>Condamné</option>
                  </select>

                  <label>Durée de peine</label>
                  <input
                    name="duree_peine"
                    value={form.duree_peine || ''}
                    onChange={champ}
                    placeholder="Ex : 10 jours"
                  />

                  <label>Date et heure de libération prévue</label>
                  <input
                    type="datetime-local"
                    name="liberation_prevue"
                    value={form.liberation_prevue || ''}
                    onChange={champ}
                  />

                  <label>Observations</label>
                  <textarea
                    name="observations"
                    rows="4"
                    value={form.observations || ''}
                    onChange={champ}
                  />

                  <button type="submit" disabled={loading}>
                    {loading
                      ? 'Enregistrement...'
                      : editingDetenu
                        ? 'Enregistrer les modifications'
                        : 'Enregistrer le détenu'}
                  </button>

                  <button type="button" onClick={() => setFormOpen(false)}>
                    Annuler
                  </button>
                </form>
              </div>
            )}
          </section>
        )}

        {page === 'archives' && (
          <section className="panel">
            <div className="panel-heading">
              <h1>Archives des détenus</h1>
              <span>{archives.length} fiche(s) archivée(s)</span>
            </div>

            {archives.map(d => (
              <div className="list-row" key={d.id}>
                <div>
                  <strong>{d.prenom} {d.nom}</strong>
                  <small>{d.id_definitif || 'Sans ID définitif'}</small>
                  <small>Motif : {d.motif_archivage || 'Non renseigné'}</small>
                  <small>
                    Archivé le : {d.date_archivage
                      ? new Date(d.date_archivage).toLocaleString('fr-FR')
                      : 'Date non renseignée'}
                  </small>
                </div>

                <span>{d.statut}</span>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => restaurerDetenu(d)}
                >
                  <RotateCcw size={16} />
                  Restaurer
                </button>
              </div>
            ))}

            {!archives.length && (
              <p className="muted">Aucun détenu archivé pour le moment.</p>
            )}
          </section>
        )}

        {page === 'extractions' && (
          <section className="panel">
            <div className="panel-heading">
              <h1>Registre des extractions</h1>

              <button
                onClick={() => {
                  setExtractionForm(initialExtraction);
                  setExtractionOpen(true);
                }}
              >
                <Plus size={17} />
                Nouvelle extraction
              </button>
            </div>

            {extractions.map(x => {
              const d = [...detenus, ...archives].find(item => item.id === x.detenu_id);

              return (
                <div className="list-row" key={x.id}>
                  <div>
                    <strong>
                      {d
                        ? `${d.prenom} ${d.nom}`
                        : `Détenu #${x.detenu_id}`}
                    </strong>

                    <small>Destination : {x.destination}</small>

                    <small>
                      Agent responsable : {x.agent_responsable || 'Non renseigné'}
                    </small>

                    <small>
                      Date de départ : {
                        x.date_extraction
                          ? new Date(x.date_extraction).toLocaleString('fr-FR')
                          : 'Non renseignée'
                      }
                    </small>

                    {x.retour_effectue ? (
                      <small>
                        Retour effectué le : {
                          x.date_retour
                            ? new Date(x.date_retour).toLocaleString('fr-FR')
                            : 'Date non renseignée'
                        }
                      </small>
                    ) : (
                      <small>Retour en attente</small>
                    )}
                  </div>

                  {x.retour_effectue ? (
                    <span>Retour effectué</span>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => notifierRetour(x.id)}
                    >
                      Notifier le retour
                    </button>
                  )}
                </div>
              );
            })}

            {!extractions.length && (
              <p className="muted">Aucune extraction enregistrée.</p>
            )}

            {extractionOpen && (
              <div className="detenu-form">
                <div className="panel-heading">
                  <h2>Nouvelle extraction</h2>

                  <button
                    type="button"
                    onClick={() => setExtractionOpen(false)}
                  >
                    <X size={17} />
                    Fermer
                  </button>
                </div>

                <form onSubmit={enregistrerExtraction}>
                  <label>Détenu concerné</label>
                  <select
                    required
                    value={extractionForm.detenu_id}
                    onChange={e =>
                      setExtractionForm({
                        ...extractionForm,
                        detenu_id: e.target.value
                      })
                    }
                  >
                    <option value="">Sélectionner un détenu</option>
                    {detenus.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.prenom} {d.nom}
                      </option>
                    ))}
                  </select>

                  <label>Destination</label>
                  <select
                    value={extractionForm.destination}
                    onChange={e =>
                      setExtractionForm({
                        ...extractionForm,
                        destination: e.target.value
                      })
                    }
                  >
                    <option>Hôpital</option>
                    <option>Tribunal</option>
                  </select>

                  <label>Date et heure</label>
                                    <input
                    type="datetime-local"
                    required
                    value={extractionForm.date_extraction}
                    onChange={e =>
                      setExtractionForm({
                        ...extractionForm,
                        date_extraction: e.target.value
                      })
                    }
                  />

                  <label>Agent responsable</label>
                  <input
                    value={extractionForm.agent_responsable}
                    onChange={e =>
                      setExtractionForm({
                        ...extractionForm,
                        agent_responsable: e.target.value
                      })
                    }
                    placeholder={`${agent.prenom} ${agent.nom}`}
                  />

                  <label>Observations</label>
                  <textarea
                    rows="3"
                    value={extractionForm.observations}
                    onChange={e =>
                      setExtractionForm({
                        ...extractionForm,
                        observations: e.target.value
                      })
                    }
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? 'Enregistrement...' : 'Enregistrer l’extraction'}
                  </button>
                </form>
              </div>
            )}
          </section>
        )}

        {page === 'agents' && (
          <section className="panel">
            <div className="panel-heading">
              <h1>Registre des agents</h1>

              {!isAdmin && (
                <button type="button" onClick={verifierAdmin}>
                  Accès administrateur
                </button>
              )}

              {isAdmin && (
                <>
                  <span>Mode administrateur activé</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAgentCreateOpen(!agentCreateOpen);
                      setEditingAgent(null);
                    }}
                  >
                    <Plus size={17} />
                    Ajouter un agent
                  </button>
                </>
              )}
            </div>

            {agentCreateOpen && isAdmin && (
              <div className="detenu-form">
                <div className="panel-heading">
                  <h2>Créer un agent</h2>
                  <button type="button" onClick={() => setAgentCreateOpen(false)}>
                    <X size={17} />
                    Fermer
                  </button>
                </div>

                <form onSubmit={ajouterAgent}>
                  <label>Nom</label>
                  <input
                    value={newAgent.nom}
                    onChange={e => setNewAgent({ ...newAgent, nom: e.target.value })}
                    required
                  />

                  <label>Prénom</label>
                  <input
                    value={newAgent.prenom}
                    onChange={e => setNewAgent({ ...newAgent, prenom: e.target.value })}
                    required
                  />

                  <label>RIO</label>
                  <input
                    value={newAgent.rio}
                    onChange={e => setNewAgent({ ...newAgent, rio: e.target.value })}
                    required
                  />

                  <label>Grade</label>
                  <select
                    value={newAgent.grade}
                    onChange={e => setNewAgent({ ...newAgent, grade: e.target.value })}
                  >
                    <option>Directeur</option>
                    <option>Directeur adjoint</option>
                    <option>Surveillant</option>
                    <option>Recrue</option>
                  </select>

                  <label>Statut</label>
                  <select
                    value={newAgent.statut}
                    onChange={e => setNewAgent({ ...newAgent, statut: e.target.value })}
                  >
                    <option>En fonction</option>
                    <option>Licencié</option>
                  </select>

                  <button type="submit" disabled={loading}>
                    {loading ? 'Ajout en cours...' : 'Créer l’agent'}
                  </button>
                </form>
              </div>
            )}

            {agents.map(a => (
              <div className="list-row" key={a.id}>
                <div>
                  <strong>{a.prenom} {a.nom}</strong>
                  <small>RIO : {a.rio}</small>
                </div>

                <span>{a.grade} — {a.statut}</span>

                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAgentCreateOpen(false);
                        setEditingAgent(a);
                        setAgentForm({
                          grade: a.grade,
                          statut: a.statut
                        });
                      }}
                    >
                      <Pencil size={16} />
                      Modifier
                    </button>

                    <button
                      type="button"
                      disabled={loading || a.rio === rio}
                      title={a.rio === rio ? 'Vous ne pouvez pas supprimer votre propre compte' : 'Supprimer cet agent'}
                      onClick={() => supprimerAgent(a)}
                    >
                      <Trash2 size={16} />
                      Supprimer
                    </button>
                  </>
                )}
              </div>
            ))}

            {!agents.length && (
              <p className="muted">Aucun agent enregistré.</p>
            )}

            {editingAgent && isAdmin && (
              <div className="detenu-form">
                <div className="panel-heading">
                  <h2>
                    Modifier l'agent : {editingAgent.prenom} {editingAgent.nom}
                  </h2>

                  <button
                    type="button"
                    onClick={() => setEditingAgent(null)}
                  >
                    <X size={17} />
                    Fermer
                  </button>
                </div>

                <form onSubmit={enregistrerAgent}>
                  <label>Grade</label>
                  <select
                    value={agentForm.grade}
                    onChange={e =>
                      setAgentForm({
                        ...agentForm,
                        grade: e.target.value
                      })
                    }
                  >
                    <option>Directeur</option>
                    <option>Directeur adjoint</option>
                    <option>Surveillant</option>
                    <option>Recrue</option>
                  </select>

                  <label>Statut</label>
                  <select
                    value={agentForm.statut}
                    onChange={e =>
                      setAgentForm({
                        ...agentForm,
                        statut: e.target.value
                      })
                    }
                  >
                    <option>En fonction</option>
                    <option>Licencié</option>
                  </select>

                  <button type="submit" disabled={loading}>
                    Enregistrer les modifications
                  </button>
                </form>
              </div>
            )}
          </section>
        )}

        {page === 'historique' && (
          <section className="panel">
            <h1>Historique</h1>
            <p className="muted">
              La consultation de l'historique sera configurée dans une prochaine étape.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
