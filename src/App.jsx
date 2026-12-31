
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
