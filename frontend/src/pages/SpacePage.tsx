import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import './SpacePage.css';
import logoIcon from '../assets/icons/logo.svg';



export type NavId =
  | 'home' | 'goals' | 'planner' | 'habits' | 'focus'
  | 'space' | 'statistics' | 'daily' | 'profile';

type IconName = 'home' | 'goals' | 'planner' | 'habits' | 'focus' | 'space' | 'statistics' | 'user';

const CUT = { stroke: '#0b0b29' } as const;

const NAV_ICONS: Record<IconName, ReactNode> = {
  home: <path d="M12 2.5 2.5 10.5V21a1 1 0 0 0 1 1H9v-6h6v6h5.5a1 1 0 0 0 1-1V10.5z" fill="currentColor" stroke="none" />,
  goals: (
    <>
      <path d="M2 4h7a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H2z" fill="currentColor" stroke="none" />
      <path d="M22 4h-7a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H22z" fill="currentColor" stroke="none" />
    </>
  ),
  planner: (
    <>
      <path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" />
      <path d="M8 11h8M8 15.5h8" style={CUT} />
    </>
  ),
  habits: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="m8 12.5 2.8 2.8L16 9.5" style={CUT} strokeWidth="2.2" />
    </>
  ),
  focus: (
    <>
      <path d="M21.2 15.9A10 10 0 1 1 8 2.8" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" fill="currentColor" />
    </>
  ),
  space: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="currentColor" stroke="none" />,
  statistics: (
    <>
      <rect x="3" y="12" width="4" height="9" rx="1" fill="currentColor" stroke="none" />
      <rect x="10" y="3" width="4" height="18" rx="1" fill="currentColor" stroke="none" />
      <rect x="17" y="8" width="4" height="13" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
      <path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill="currentColor" stroke="none" />
    </>
  ),
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {NAV_ICONS[name]}
    </svg>
  );
}






const ART_FILES = import.meta.glob('../assets/images/cosmos/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const STARS_PER_CONSTELLATION = 30;
const POINTS_PER_STAR = 5;

function artOf(categoryId: string): string | undefined {
  return Object.entries(ART_FILES).find(([path]) =>
    path.split('/').pop()?.startsWith(categoryId),
  )?.[1];
}

export const MAX_XP = STARS_PER_CONSTELLATION * POINTS_PER_STAR;

export interface Category {
  id: string;
  name: string;
  
  color: string;
  accent: string;
  
  label: string;
  
  pos: { x: number; y: number };
}

export interface Star {
  
  x: number;
  y: number;
  
  r: number;
}

export interface Constellation {
  id: string;
  categoryId: string;
  
  order: number;
  name: string;
  
  stars: Star[];
  
  edges: [number, number][];
  
  artSize?: [number, number];
  
  line?: string;
  lineOpacity?: number;
  lineWidth?: number;
  glow?: string;
}

export const CATEGORIES: Category[] = [
  { id: 'health', name: "Здоров'я", color: '#B8F28E', accent: '#7CD6A0', label: '#9FD67A', pos: { x: 46.7, y: 16.5 } },
  { id: 'study', name: 'Навчання', color: '#B596FF', accent: '#E0C8FF', label: '#8A90E7', pos: { x: 59.5, y: 25 } },
  { id: 'work', name: 'Робота', color: '#FF9A7A', accent: '#FFC98A', label: '#D16B66', pos: { x: 67.5, y: 46.5 } },
  { id: 'growth', name: 'Саморозвиток', color: '#FF8FD0', accent: '#FFB070', label: '#D27DD5', pos: { x: 64.9, y: 69 } },
  { id: 'relations', name: 'Стосунки', color: '#FF9AD8', accent: '#C78CFF', label: '#E58AD8', pos: { x: 51.4, y: 79.5 } },
  { id: 'finance', name: 'Фінанси', color: '#FFB070', accent: '#FF8A70', label: '#E0805A', pos: { x: 39.3, y: 78 } },
  { id: 'home', name: 'Побут', color: '#E8F7B0', accent: '#7FE0B0', label: '#B9DC8C', pos: { x: 31.4, y: 57.5 } },
  { id: 'hobby', name: 'Хобі', color: '#A8A0FF', accent: '#E0C8FF', label: '#8A90E7', pos: { x: 35.7, y: 30 } },
  { id: 'harmony', name: 'Гармонія', color: '#8FD8FF', accent: '#C8ECFF', label: '#6CC8F2', pos: { x: 49.6, y: 50 } },
];

interface ArtLayout {
  size: [number, number];
  
  stars: [number, number, number][];
  edges: [number, number][];
  
  line?: string;
  lineOpacity?: number;
  lineWidth?: number;
  glow?: string;
}

const ART_LAYOUT: Record<string, ArtLayout> = {
  health: {"size":[1254,1254],"stars":[[55.09,17.79,1.34],[50.41,28.4,0.58],[66.64,20.91,0.58],[50.09,36.83,1.34],[38.86,24.03,0.58],[84.43,18.1,1.34],[40.42,27.77,0.58],[59.77,27.77,0.58],[84.43,27.15,0.58],[25.44,29.65,0.58],[74.75,29.96,0.58],[12.64,22.16,1.34],[16.7,44.32,1.34],[83.18,44.32,1.34],[20.44,60.86,0.58],[79.43,60.86,0.58],[33.55,76.15,0.58],[66.64,76.15,0.58],[91.29,77.4,0.58],[50.09,88.64,1.34],[42.92,41.51,1.34],[37.92,64.92,0.58],[48.85,71.78,0.58],[33.24,52.74,0.58],[54.15,49.93,0.58],[29.18,58.05,0.58],[57.58,58.05,0.58],[4.52,58.36,0.58],[95.66,58.05,0.58],[9.83,83.02,0.58]],"edges":[[0,1],[0,2],[1,3],[1,4],[2,5],[3,6],[3,7],[5,8],[6,9],[7,10],[9,11],[9,12],[10,13],[12,14],[13,15],[14,16],[15,17],[15,18],[16,19],[17,19],[20,21],[20,22],[21,23],[22,24],[23,25],[24,26],[25,27],[26,28],[27,29]],"line":"#EEFFE4","lineOpacity":0.7,"lineWidth":0.16,"glow":"#DAFFBE"},
  study: {"size":[1254,1254],"stars":[[73.41,6.36,0.55],[82.23,24.77,0.58],[50.59,13.36,1.37],[60.71,28.92,0.58],[39.7,16.47,0.58],[61.49,16.47,0.55],[50.59,19.84,0.55],[19.21,23.47,1.33],[55.26,30.22,1.37],[45.93,30.22,1.3],[50.59,36.18,0.58],[61.74,36.7,0.58],[39.44,36.7,0.62],[50.59,52.0,0.55],[64.86,52.0,0.58],[36.33,52.0,0.55],[50.59,70.93,1.3],[60.71,66.26,0.58],[40.48,66.26,0.55],[50.59,75.08,1.33],[50.59,88.56,1.33],[69.27,70.93,0.55],[31.92,70.93,0.51],[50.59,95.57,1.37],[69.27,83.9,0.62],[31.92,83.9,0.62],[87.94,73.52,0.55],[13.51,73.52,0.55],[89.23,86.49,0.62],[11.95,86.49,0.58]],"edges":[[0,1],[0,2],[1,3],[2,4],[2,5],[3,5],[4,6],[4,7],[5,6],[6,8],[6,9],[8,10],[8,11],[9,10],[9,12],[10,13],[11,14],[12,15],[13,16],[14,17],[15,18],[16,17],[16,18],[16,19],[19,20],[19,21],[19,22],[20,23],[20,24],[20,25],[21,26],[22,27],[24,28],[25,29],[26,28],[27,29]],"line":"#F7EFFF","lineOpacity":0.6,"lineWidth":0.162,"glow":"#E3CDFF"},
  work: {"size":[1254,1254],"stars":[[75.52,6.83,0.58],[84.15,17.12,1.34],[51.93,9.82,1.34],[93.12,31.74,0.58],[58.9,23.1,0.58],[44.62,23.1,0.58],[51.93,37.72,1.34],[81.16,49.35,0.58],[60.9,43.7,0.58],[28.67,25.1,0.58],[42.63,43.7,0.58],[59.24,62.64,0.58],[22.36,19.12,1.34],[22.36,31.41,0.58],[44.29,62.64,0.58],[9.07,55.33,0.58],[67.54,72.94,1.34],[16.05,25.1,0.58],[35.98,72.94,1.34],[55.91,67.29,0.58],[94.45,62.64,0.58],[47.61,67.29,0.58],[55.58,75.93,0.58],[47.94,75.93,0.58],[51.93,86.23,1.34],[51.93,93.2,1.34],[65.88,86.89,0.58],[37.64,86.89,0.58],[75.52,87.89,0.58],[28.01,87.89,0.58]],"edges":[[0,1],[0,2],[1,3],[2,4],[2,5],[2,6],[3,7],[4,6],[4,8],[5,6],[5,9],[5,10],[7,8],[8,11],[9,12],[9,13],[10,14],[10,15],[11,16],[12,17],[13,17],[14,18],[16,19],[16,20],[18,21],[19,21],[19,22],[21,23],[22,23],[22,24],[23,24],[24,25],[25,26],[25,27],[26,28],[27,29]],"line":"#FFF0E0","lineOpacity":0.7,"lineWidth":0.16,"glow":"#FFCE9F"},
  growth: {"size":[1254,1254],"stars":[[50.17,6.55,1.27],[53.87,11.98,0.58],[46.22,11.98,0.58],[49.92,19.13,1.27],[58.8,22.34,0.55],[49.92,30.48,1.27],[59.3,33.44,0.55],[40.79,33.44,0.55],[49.92,41.34,0.55],[71.39,25.55,0.55],[63.49,50.71,0.58],[78.05,41.09,0.55],[28.7,25.55,0.58],[36.85,50.96,0.55],[22.04,41.34,0.55],[49.92,51.95,0.55],[87.42,17.16,0.58],[82.0,57.13,0.58],[92.11,45.53,0.58],[95.32,29.99,1.23],[12.67,17.41,0.55],[18.09,57.13,0.55],[7.98,45.53,0.58],[4.77,29.99,1.17],[49.92,62.56,1.2],[72.87,48.0,0.55],[27.22,48.0,0.62],[56.83,75.88,0.62],[43.51,75.88,0.55],[50.17,93.15,1.23]],"edges":[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[5,6],[5,7],[5,8],[6,9],[6,10],[6,11],[7,12],[7,13],[7,14],[8,15],[9,16],[10,15],[10,17],[11,18],[11,19],[12,20],[13,15],[13,21],[14,22],[14,23],[15,24],[16,19],[17,25],[18,25],[20,23],[21,26],[22,26],[24,27],[24,28],[24,29],[27,29],[28,29]],"line":"#FFF2D8","lineOpacity":0.77,"lineWidth":0.197,"glow":"#FFDAA2"},
  relations: {"size":[1254,1254],"stars":[[40.74,25.52,1.2],[46.26,29.12,0.52],[26.58,34.64,0.55],[50.1,36.8,1.17],[24.42,47.61,1.17],[53.94,29.12,0.55],[62.35,34.4,0.48],[37.86,34.4,0.52],[30.42,63.69,0.55],[59.46,25.52,1.2],[65.47,56.73,0.48],[34.74,56.73,0.55],[39.06,63.45,0.55],[40.74,72.81,0.55],[73.63,34.64,0.48],[59.46,72.81,0.52],[28.5,63.93,0.55],[50.1,79.05,1.2],[75.79,47.61,1.17],[61.39,63.45,0.55],[69.79,63.69,0.48],[20.82,71.13,0.55],[44.58,83.13,0.55],[55.62,83.13,0.55],[71.71,63.93,0.48],[5.22,68.97,1.23],[16.02,83.37,0.55],[84.19,83.37,0.52],[79.39,71.13,0.55],[94.99,68.97,1.2]],"edges":[[0,1],[0,2],[1,3],[2,4],[3,5],[3,6],[3,7],[4,8],[5,9],[6,10],[7,11],[8,12],[8,13],[9,14],[10,15],[11,13],[12,13],[12,16],[13,17],[14,18],[15,17],[15,19],[15,20],[16,21],[17,22],[17,23],[18,20],[19,24],[21,25],[22,26],[23,27],[24,28],[25,26],[27,29],[28,29]],"line":"#FFEDF9","lineOpacity":0.6,"lineWidth":0.146,"glow":"#FFC1EE"},
  finance: {"size":[1254,1254],"stars":[[11.71,7.37,1.34],[14.47,49.82,1.34],[17.24,36.36,0.58],[17.24,63.63,0.58],[24.83,24.97,0.58],[24.83,75.02,0.58],[36.22,17.38,0.58],[36.22,82.61,0.58],[50.02,14.62,1.34],[50.02,85.37,1.34],[63.48,17.38,0.58],[63.48,82.61,0.58],[74.87,24.97,0.58],[74.87,75.02,0.58],[82.47,36.36,0.58],[82.47,63.63,0.58],[91.09,92.96,0.58],[85.23,49.82,1.34],[50.02,23.94,0.58],[61.07,36.36,1.34],[51.06,32.22,0.58],[42.43,39.81,0.58],[51.4,48.79,1.34],[60.03,58.45,0.58],[65.9,48.79,0.58],[34.15,48.79,0.58],[50.71,67.08,0.58],[38.63,61.9,1.34],[34.15,53.96,0.58],[65.9,53.96,0.58]],"edges":[[0,1],[1,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,8],[7,9],[8,10],[9,11],[10,12],[11,13],[12,14],[13,15],[13,16],[14,17],[15,17],[18,19],[19,20],[20,21],[21,22],[22,23],[22,24],[22,25],[23,26],[26,27],[28,29]],"line":"#FFE9D8","lineOpacity":0.7,"lineWidth":0.16,"glow":"#FFD59D"},
  home: {"size":[1254,1254],"stars":[[23.98,9.38,0.68],[11.63,15.7,1.5],[34.89,20.3,0.68],[50.4,32.93,1.44],[64.18,35.8,0.68],[50.4,50.74,1.47],[22.54,55.9,0.68],[78.25,55.9,0.65],[65.91,24.32,0.68],[37.19,68.54,0.65],[63.61,68.54,0.65],[27.14,56.19,0.68],[73.66,56.19,0.68],[61.31,18.29,0.65],[50.4,69.98,1.5],[27.14,86.92,1.5],[73.66,87.21,1.47],[67.34,13.12,1.44],[45.8,86.92,0.68],[54.99,86.92,0.68],[13.07,87.78,0.71],[39.49,80.03,0.65],[77.1,83.76,0.68],[13.07,76.87,0.68],[81.41,78.88,0.65],[20.82,68.54,0.71],[5.31,68.54,0.68],[87.73,78.02,0.68],[13.07,59.06,1.44],[94.05,78.88,0.68]],"edges":[[0,1],[0,2],[2,3],[3,4],[3,5],[3,6],[3,7],[4,8],[5,9],[5,10],[6,11],[7,12],[8,13],[9,14],[10,14],[11,12],[11,15],[12,16],[13,17],[14,18],[14,19],[15,18],[15,20],[15,21],[16,19],[16,22],[18,19],[18,21],[20,23],[22,24],[23,25],[23,26],[24,27],[25,28],[26,28],[27,29]],"line":"#FFFDE3","lineOpacity":0.77,"lineWidth":0.228,"glow":"#FFFBAF"},
  hobby: {"size":[1254,1254],"stars":[[48.78,22.89,1.36],[69.22,27.74,0.62],[21.88,33.12,0.65],[83.48,40.38,0.68],[13.27,51.94,1.36],[87.78,52.21,1.43],[28.34,44.68,0.62],[25.65,74.0,0.68],[73.52,46.3,0.62],[77.83,66.2,0.62],[38.56,36.07,0.65],[28.6,79.65,1.39],[41.52,72.39,0.62],[44.47,83.68,1.36],[64.65,36.88,0.68],[71.37,68.08,0.65],[61.69,72.39,0.62],[51.74,33.38,0.65],[7.89,88.53,0.68],[63.3,82.61,1.43],[86.97,34.19,1.36],[83.75,8.64,1.43],[71.64,14.02,0.62],[95.58,14.02,0.65],[79.44,24.24,0.62],[87.78,24.24,0.68],[18.92,5.68,0.65],[8.7,8.37,1.43],[16.77,23.16,0.65],[6.82,20.47,0.65]],"edges":[[0,1],[0,2],[1,3],[2,4],[3,5],[4,6],[4,7],[5,8],[5,9],[6,10],[7,11],[7,12],[7,13],[8,14],[9,15],[9,16],[10,17],[11,18],[12,13],[12,16],[13,16],[14,17],[15,19],[15,20],[21,22],[21,23],[21,24],[21,25],[22,24],[23,25],[24,25],[26,27],[26,28],[27,29],[28,29]],"line":"#FFF9F3","lineOpacity":0.78,"lineWidth":0.222,"glow":"#E3D0FF"},
  harmony: {"size":[1254,1254],"stars":[[59.87,12.43,1.31],[72.19,26.27,0.55],[43.52,23.25,0.55],[39.5,15.95,0.58],[77.48,23.25,0.58],[82.0,34.31,1.27],[34.72,45.88,1.37],[69.18,47.14,1.37],[24.15,32.05,1.27],[85.02,22.74,0.62],[82.0,59.97,1.37],[40.5,63.99,0.55],[94.83,47.14,1.37],[8.31,42.87,0.55],[24.97,61.18,0.69],[90.3,26.01,0.55],[77.73,79.33,0.55],[56.85,76.32,1.37],[30.44,65.75,0.55],[83.26,85.37,0.58],[67.16,76.32,1.31],[54.34,78.58,0.58],[40.5,74.05,0.62],[24.41,62.48,1.31],[81.5,90.15,1.34],[46.29,83.36,0.62],[15.85,62.99,0.55],[65.4,90.15,0.55],[47.29,88.89,0.52],[9.82,66.51,0.58]],"edges":[[0,1],[0,2],[0,3],[1,4],[1,5],[2,6],[2,7],[3,8],[4,9],[5,10],[6,11],[7,12],[8,13],[8,14],[9,15],[10,16],[11,17],[14,18],[16,19],[16,20],[17,21],[17,22],[18,22],[18,23],[19,24],[20,21],[21,25],[23,26],[24,27],[25,28],[26,29],[27,28]],"line":"#F0FAFF","lineOpacity":0.63,"lineWidth":0.175,"glow":"#C9ECFF"}
};

export const CONSTELLATIONS: Constellation[] = CATEGORIES.map((cat) => {
  const base = { id: `${cat.id}-1`, categoryId: cat.id, order: 1, name: cat.name };
  const lay = ART_LAYOUT[cat.id];
  if (!lay) return { ...base, stars: [], edges: [] };
  return {
    ...base,
    artSize: lay.size,
    stars: lay.stars.map(([x, y, r]) => ({ x, y, r })),
    edges: lay.edges,
    line: lay.line,
    lineOpacity: lay.lineOpacity,
    lineWidth: lay.lineWidth,
    glow: lay.glow,
  };
});


export const getCategory = (id: string): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const constellationsOf = (categoryId: string): Constellation[] =>
  CONSTELLATIONS.filter((c) => c.categoryId === categoryId).sort((a, b) => a.order - b.order);







const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'https://stellora-api.duckdns.org'
).replace(/\/$/, '');

const TOKEN_KEYS = ['accessToken', 'access_token', 'stellora_access_token', 'stellora_token', 'token'];
const SESSION_KEYS = ['stellora_session', 'session', 'auth'];

function readAccessToken(): string | null {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of TOKEN_KEYS) {
        const value = storage.getItem(key);
        if (value) return value.replace(/^"|"$/g, '');
      }
      for (const key of SESSION_KEYS) {
        const raw = storage.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as { accessToken?: string; token?: string };
          const token = parsed.accessToken ?? parsed.token;
          if (token) return token;
        } catch {
          
        }
      }
    }
  } catch {
    
  }
  return null;
}

async function apiGet<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  const token = readAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${path}`, { headers });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

interface ApiCategory {
  id: number;
  code: string;
  name: string;
}
interface ApiHabitStats {
  habits: { habitId: string; categoryId: number; completedCount: number }[];
}

const normalize = (s: string) => s.toLowerCase().replace(/[’ʼ`´]/g, "'").trim();


const SPHERE_KEYWORDS: [string, string[]][] = [
  ['health', ["здоров'я", 'health']],
  ['study', ['навчання', 'study', 'learning', 'education']],
  ['work', ['робота', 'work', 'career']],
  ['growth', ['саморозвиток', 'growth', 'self']],
  ['relations', ['стосунки', 'relation']],
  ['finance', ['фінанси', 'finance', 'money']],
  ['home', ['побут', 'home', 'household']],
  ['hobby', ['хобі', 'hobby', 'hobbies']],
  ['harmony', ['гармонія', 'harmony']],
];

function sphereOfApiCategory(c: ApiCategory): string | null {
  const text = `${normalize(c.name)} ${normalize(c.code)}`;
  for (const [sphere, words] of SPHERE_KEYWORDS) {
    if (words.some((w) => text.includes(w))) return sphere;
  }
  return null;
}


const TASK_CATEGORY_TO_SPHERE: Record<string, string> = {
  'Навчання': 'study',
  'Робота': 'work',
  'Командна робота': 'work',
  'Саморозвиток': 'growth',
  'Здоров’я': 'health',
  'Особисте': 'harmony',
  'Відпочинок': 'hobby',
  'Фінанси': 'finance',
  'Побут': 'home',
};

export type CosmosEventType = 'goal' | 'focus';
export type ConstellationStatus = 'locked' | 'active' | 'completed';

export interface CosmosEvent {
  key: string;
  type: CosmosEventType;
  sourceId: string;
  categoryId: string;
  points: number;
  at: string;
}

export interface ConstellationProgress {
  constellationId: string;
  categoryId: string;
  
  progress: number;
  
  litStars: number;
  status: ConstellationStatus;
}

export interface CosmosSnapshot {
  items: ConstellationProgress[];
  spheres: number;
  litStarsTotal: number;
  completedCount: number;
}

export interface AddEventInput {
  type: CosmosEventType;
  
  sourceId: string;
  categoryId: string;
  
  minutes?: number;
}

export type AddEventResult =
  | { ok: true; points: number }
  | { ok: false; reason: 'duplicate' | 'invalid' | 'daily-cap' | 'no-points' };

const EVENTS_KEY = 'stellora.cosmos.events.v1';
export const COSMOS_CHANGED = 'stellora:cosmos-changed';

const DAILY_CAP_PER_CATEGORY: number | null = null;

export function pointsFor(type: CosmosEventType, minutes = 0): number {
  return type === 'goal' ? 10 : Math.floor(minutes / 25);
}


export function computeSnapshot(totals: Record<string, number>): CosmosSnapshot {
  const items: ConstellationProgress[] = [];
  for (const cat of CATEGORIES) {
    let remaining = Math.max(0, Math.floor(totals[cat.id] ?? 0));
    let prevCompleted = true; 
    for (const c of constellationsOf(cat.id)) {
      if (!prevCompleted) {
        items.push({ constellationId: c.id, categoryId: cat.id, progress: 0, litStars: 0, status: 'locked' });
        continue;
      }
      const progress = Math.min(MAX_XP, remaining);
      remaining -= progress; 
      const completed = progress >= MAX_XP;
      items.push({
        constellationId: c.id,
        categoryId: cat.id,
        progress,
        litStars: Math.min(STARS_PER_CONSTELLATION, Math.floor(progress / POINTS_PER_STAR)),
        status: completed ? 'completed' : 'active',
      });
      prevCompleted = completed;
    }
  }
  return {
    items,
    spheres: CATEGORIES.length,
    litStarsTotal: items.reduce((a, i) => a + i.litStars, 0),
    completedCount: items.filter((i) => i.status === 'completed').length,
  };
}

function readEvents(): CosmosEvent[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EVENTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as CosmosEvent[]) : [];
  } catch {
    return [];
  }
}

function writeEvents(events: CosmosEvent[]) {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  } catch {
    
  }
  window.dispatchEvent(new Event(COSMOS_CHANGED));
}


function readDoneTasks(): { category: string }[] {
  try {
    let scope = 'guest';
    const rawUser = localStorage.getItem('stellora_user');
    if (rawUser) {
      const u = JSON.parse(rawUser) as Record<string, string>;
      scope = u.id || u.email || u.name || scope;
    }
    const raw = localStorage.getItem(`stellora:${scope}:tasks`) ?? localStorage.getItem('stellora_planner_tasks');
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as { done?: boolean; category: string }[]).filter((t) => t.done) : [];
  } catch {
    return [];
  }
}

const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;


async function loadHabitPoints(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  try {
    const [cats, stats] = await Promise.all([
      apiGet<ApiCategory[]>('/api/categories'),
      apiGet<ApiHabitStats>(`/api/statistics/habits?from=2020-01-01&to=${localDate()}`),
    ]);
    const sphereById = new Map<number, string>();
    cats.forEach((c) => {
      const s = sphereOfApiCategory(c);
      if (s) sphereById.set(c.id, s);
    });
    for (const h of stats.habits ?? []) {
      const sphere = sphereById.get(h.categoryId);
      if (sphere) out[sphere] = (out[sphere] ?? 0) + Math.max(0, h.completedCount); 
    }
  } catch {
    
  }
  return out;
}

export const cosmosApi = {
  
  async getSnapshot(): Promise<CosmosSnapshot> {
    const totals: Record<string, number> = { ...(await loadHabitPoints()) };
    const add = (sphere: string | undefined, pts: number) => {
      if (sphere) totals[sphere] = (totals[sphere] ?? 0) + pts;
    };
    readDoneTasks().forEach((t) => add(TASK_CATEGORY_TO_SPHERE[t.category], 2)); 
    readEvents().forEach((e) => add(e.categoryId, e.points));
    return computeSnapshot(totals);
  },

  
  async addEvent(input: AddEventInput): Promise<AddEventResult> {
    const points = pointsFor(input.type, input.minutes);
    if (!input.sourceId || !CATEGORIES.some((c) => c.id === input.categoryId)) return { ok: false, reason: 'invalid' };
    if (points === 0) return { ok: false, reason: 'no-points' };

    const events = readEvents();
    const key = `${input.type}:${input.sourceId}`;
    if (events.some((e) => e.key === key)) return { ok: false, reason: 'duplicate' };

    if (DAILY_CAP_PER_CATEGORY !== null) {
      const today = new Date().toDateString();
      const used = events
        .filter((e) => e.categoryId === input.categoryId && new Date(e.at).toDateString() === today)
        .reduce((a, e) => a + e.points, 0);
      if (used + points > DAILY_CAP_PER_CATEGORY) return { ok: false, reason: 'daily-cap' };
    }

    events.push({ key, type: input.type, sourceId: input.sourceId, categoryId: input.categoryId, points, at: new Date().toISOString() });
    writeEvents(events);
    return { ok: true, points };
  },

  
  async removeEvent(type: CosmosEventType, sourceId: string): Promise<void> {
    const key = `${type}:${sourceId}`;
    const events = readEvents();
    const next = events.filter((e) => e.key !== key);
    if (next.length !== events.length) writeEvents(next);
  },

  
  async reset(): Promise<void> {
    writeEvents([]);
  },
};



interface Props {
  
  density?: number;
  className?: string;
}

interface Spark {
  x: number; 
  y: number; 
  r: number;
  phase: number;
  speed: number;
  vx: number; 
  vy: number;
  rgb: string;
  big: boolean;
}

const TINTS = ['255,255,255', '255,255,255', '214,196,255', '255,206,240', '190,214,255'];

function Starfield({ density = 1, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let sparks: Spark[] = [];
    let raf = 0;

    const make = (): Spark => {
      const big = Math.random() < 0.07;
      return {
        x: Math.random(),
        y: Math.random(),
        r: big ? 1.1 + Math.random() * 0.9 : 0.3 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 4 - 1,
        rgb: TINTS[Math.floor(Math.random() * TINTS.length)],
        big,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(520, Math.round(((w * h) / 2600) * density));
      sparks = Array.from({ length: count }, make);
    };

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of sparks) {
        if (!reduce) {
          s.x += (s.vx * dt) / w;
          s.y += (s.vy * dt) / h;
          if (s.x < -0.02) s.x = 1.02;
          if (s.x > 1.02) s.x = -0.02;
          if (s.y < -0.02) s.y = 1.02;
          if (s.y > 1.02) s.y = -0.02;
        }
        const tw = reduce ? 0.7 : 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const a = 0.2 + 0.8 * tw;
        const px = s.x * w;
        const py = s.y * h;

        ctx.fillStyle = `rgba(${s.rgb},${a * (s.big ? 1 : 0.8)})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r * (0.8 + 0.4 * tw), 0, Math.PI * 2);
        ctx.fill();

        if (s.big) {
          
          ctx.fillStyle = `rgba(${s.rgb},${a * 0.12})`;
          ctx.beginPath();
          ctx.arc(px, py, s.r * 4.5, 0, Math.PI * 2);
          ctx.fill();

          const len = s.r * (3 + 7 * tw);
          ctx.strokeStyle = `rgba(${s.rgb},${a * 0.75})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px - len, py);
          ctx.lineTo(px + len, py);
          ctx.moveTo(px, py - len);
          ctx.lineTo(px, py + len);
          ctx.stroke();
        }
      }
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0, 0);
    });
    ro.observe(canvas);

    if (reduce) {
      draw(0, 0);
    } else {
      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        draw(now / 1000, dt);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

interface CosmosProps {
  onNavigate?: (id: NavId) => void;
}



const NAV_ITEMS: { id: NavId; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Головна', icon: 'home' },
  { id: 'goals', label: 'Цілі', icon: 'goals' },
  { id: 'planner', label: 'Планувальник', icon: 'planner' },
  { id: 'habits', label: 'Звички', icon: 'habits' },
  { id: 'focus', label: 'Фокус', icon: 'focus' },
  { id: 'space', label: 'Космос', icon: 'space' },
  { id: 'statistics', label: 'Статистика', icon: 'statistics' },
];

const EMPTY: CosmosSnapshot = { items: [], spheres: CATEGORIES.length, litStarsTotal: 0, completedCount: 0 };

const IS_DEV = typeof location !== 'undefined' && location.search.includes('cosmosdev');




function sparklePath(x: number, y: number, r: number, ar = 1): string {
  
  const L = r * 1.3; 
  const c = L * 0.1; 
  const kx = 1 / ar;
  const X = (d: number) => +(x + d * kx).toFixed(3);
  const Y = (d: number) => +(y + d).toFixed(3);
  const q = (sx: number, sy: number, ex: number, ey: number) => `Q${X(sx * c)} ${Y(sy * c)} ${X(ex)} ${Y(ey)}`;
  return (
    `M${X(0)} ${Y(-L)}` +
    q(1, -1, L, 0) +
    q(1, 1, 0, L) +
    q(-1, 1, -L, 0) +
    q(-1, -1, 0, -L) +
    'Z'
  );
}


const haloRadius = (r: number) => r * 1.3 + 0.7;

function ConstellationArt({
  c,
  cat,
  litStars,
  locked = false,
  detail = false,
}: {
  c: Constellation;
  cat: Category;
  litStars: number;
  locked?: boolean;
  detail?: boolean;
}) {
  const art = artOf(cat.id);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [aw, ah] = size ?? c.artSize ?? [1, 1];
  const hostRef = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const read = () => setHost([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  
  const k = Math.min(host[0] / aw, host[1] / ah);
  const boxW = Math.max(0, Math.floor(aw * k));
  const boxH = Math.max(0, Math.floor(ah * k));
  const stars = c.stars;
  const frac = Math.min(1, litStars / STARS_PER_CONSTELLATION);
  
  
  const artOpacity = locked ? 0.35 : 1;
  
  const complete = !locked && frac >= 1;
  const glowId = `cs-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const kx = ah / aw; 

  return (
    <div ref={hostRef} className={`cs-host${detail ? ' is-detail' : ''}`}>
    <div
      className={`cs-art${complete ? ' is-complete' : ''}`}
      role="img"
      aria-label={`Сузір'я ${c.name}`}
      style={{
        ['--c' as string]: cat.color,
        ['--a' as string]: cat.accent,
        ['--line' as string]: c.line ?? '#ffffff',
        ['--line-o' as string]: String(c.lineOpacity ?? 0.85),
        ['--line-w' as string]: String(c.lineWidth ?? 0.28),
        width: boxW,
        height: boxH,
      }}
    >
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="cs-key" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1 1 1 0 -0.42" />
        </filter>
      </svg>
      {art && (
        <img
          className="cs-img"
          src={art}
          alt=""
          draggable={false}
          style={{ opacity: artOpacity }}
          onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
        />
      )}
      <svg className="cs-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {}
          <radialGradient id={glowId}>
            <stop offset="0" stopColor={c.glow ?? cat.accent} stopOpacity="0.8" />
            <stop offset="0.4" stopColor={c.glow ?? cat.accent} stopOpacity="0.62" />
            <stop offset="0.7" stopColor={c.glow ?? cat.accent} stopOpacity="0.22" />
            <stop offset="1" stopColor={c.glow ?? cat.accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="cs-lines">
          {c.edges.map(([a, b], i) => (
            <line
              key={i}
              className={a < litStars && b < litStars ? 'is-lit' : ''}
              pathLength={1}
              x1={stars[a].x}
              y1={stars[a].y}
              x2={stars[b].x}
              y2={stars[b].y}
            />
          ))}
        </g>
        {stars.map((s, i) =>
          i < litStars ? (
            <g key={i} className="cs-star is-lit" style={{ ['--d' as string]: `${(i % 9) * 0.37}s` }}>
              <ellipse className="cs-halo" cx={s.x} cy={s.y} rx={haloRadius(s.r) * kx} ry={haloRadius(s.r)} fill={`url(#${glowId})`} />
              <path className="cs-spark" d={sparklePath(s.x, s.y, s.r, aw / ah)} />
              <ellipse className="cs-core" cx={s.x} cy={s.y} rx={s.r * 0.3 * kx} ry={s.r * 0.3} />
            </g>
          ) : null,
        )}
      </svg>
    </div>
    </div>
  );
}



const Svg = ({ children, size = 16 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IconGrid = () => (
  <Svg size={22}>
    {[5, 12, 19].flatMap((x) => [5, 12, 19].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="currentColor" />))}
  </Svg>
);
const IconSpark = () => (
  <Svg size={22}>
    <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" fill="currentColor" />
  </Svg>
);
const IconCheckCircle = ({ size = 22 }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12.5 3 3 5-6" />
  </Svg>
);
const IconBolt = ({ size = 18 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" />
  </Svg>
);
const IconLock = ({ size = 14 }: { size?: number }) => (
  <Svg size={size}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Svg>
);
const IconBulb = ({ size = 18 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" />
  </Svg>
);
const IconStar = ({ size = 18 }: { size?: number }) => (
  <Svg size={size}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" />
  </Svg>
);



function StatusBadge({ status }: { status: ConstellationStatus }) {
  if (status === 'completed')
    return (
      <span className="cs-badge is-completed">
        <IconCheckCircle size={14} /> Завершено
      </span>
    );
  if (status === 'locked')
    return (
      <span className="cs-badge is-locked">
        <IconLock /> Заблоковано
      </span>
    );
  return (
    <span className="cs-badge is-active">
      <span className="cs-badge-dot" /> У розвитку
    </span>
  );
}



export default function SpacePage({ onNavigate }: CosmosProps) {
  const [snap, setSnap] = useState<CosmosSnapshot>(EMPTY);
  const [openId, setOpenId] = useState<string | null>(null);
  
  const [previewLocked, setPreviewLocked] = useState(false);

  const load = useCallback(async () => {
    setSnap(await cosmosApi.getSnapshot());
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener(COSMOS_CHANGED, load);
    window.addEventListener('focus', load); 
    return () => {
      window.removeEventListener(COSMOS_CHANGED, load);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  const progressOf = useMemo(() => {
    const m = new Map<string, ConstellationProgress>();
    snap.items.forEach((i) => m.set(i.constellationId, i));
    return m;
  }, [snap]);

  const opened = openId ? CONSTELLATIONS.find((c) => c.id === openId) : undefined;

  return (
    <main className="cosmos-page">
      <header className="cosmos-header">
        <a className="cosmos-brand" href="#home" aria-label="Stellora">
          <img className="cosmos-brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>
      </header>

      <div className="cosmos-shell">
        <aside className="cosmos-sidebar" aria-label="Головне меню">
          <nav className="cosmos-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`cosmos-nav-item${item.id === 'space' ? ' is-active' : ''}`}
                aria-current={item.id === 'space' ? 'page' : undefined}
                onClick={() => {
                  if (item.id === 'space') setOpenId(null);
                  else onNavigate?.(item.id);
                }}
              >
                <Icon name={item.icon} className="cosmos-nav-icon" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="cosmos-nav-item cosmos-profile" onClick={() => onNavigate?.('profile')}>
            <Icon name="user" className="cosmos-nav-icon" />
            <span>Профіль</span>
          </button>
        </aside>

        <section className="cosmos-main">
          {opened ? (
            <Detail
              c={opened}
              progress={progressOf.get(opened.id)}
              forceLocked={previewLocked}
              onBack={() => {
                setOpenId(null);
                setPreviewLocked(false);
              }}
            />
          ) : (
            <MapView snap={snap} progressOf={progressOf} onOpen={setOpenId} />
          )}
          {IS_DEV && <DevPanel previewLocked={previewLocked} setPreviewLocked={setPreviewLocked} />}
        </section>
      </div>
    </main>
  );
}




const MAP_W = 913;
const MAP_H = 855;
const MAP_CX = 437;
const MAP_CY = 432;
const MAP_ART = 175;

const LABEL_SHIFT = (MAP_ART - 150) / 2;

const MAP_POS: Record<string, { x: number; y: number; ny: number; my: number }> = {
  health: { x: 400, y: 105, ny: 220, my: 243 },
  study: { x: 625, y: 190, ny: 280, my: 305 },
  hobby: { x: 215, y: 235, ny: 318, my: 342 },
  work: { x: 712, y: 388, ny: 488, my: 511 },
  harmony: { x: 437, y: 405, ny: 520, my: 546 },
  home: { x: 150, y: 455, ny: 543, my: 567 },
  growth: { x: 672, y: 616, ny: 706, my: 729 },
  finance: { x: 275, y: 655, ny: 740, my: 763 },
  relations: { x: 475, y: 720, ny: 785, my: 809 },
};

function MapStage({ children }: { children: (k: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<[number, number]>([MAP_W, MAP_H]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const k = Math.max(0.2, Math.min(box[0] / MAP_W, box[1] / MAP_H));
  return (
    <div className="cosmos-map" ref={ref}>
      <Starfield className="cosmos-bg" />
      <div className="cosmos-stage" style={{ width: MAP_W * k, height: MAP_H * k }}>
        {children(k)}
      </div>
    </div>
  );
}

function MapView({
  snap,
  progressOf,
  onOpen,
}: {
  snap: CosmosSnapshot;
  progressOf: Map<string, ConstellationProgress>;
  onOpen: (id: string) => void;
}) {
  return (
    <>
      <div className="cosmos-top">
        <div className="cosmos-title">
          <h1>
            Мій космос
            <svg className="cosmos-title-spark" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 2l1.6 5.4L17 9l-5.4 1.6L10 16l-1.6-5.4L3 9l5.4-1.6z" fill="#C9A7FF" />
              <path d="M19 12l.9 2.6 2.6.9-2.6.9L19 19l-.9-2.6-2.6-.9 2.6-.9z" fill="#E8D7FF" />
            </svg>
          </h1>
          <p>Карта сузір’їв</p>
        </div>

        <div className="cosmos-stats">
          <div className="cosmos-stat">
            <span className="cosmos-stat-icon is-violet"><IconGrid /></span>
            <span>
              <strong>{snap.spheres}</strong>
              <small>Сфер життя</small>
            </span>
          </div>
          <div className="cosmos-stat">
            <span className="cosmos-stat-icon is-yellow"><IconSpark /></span>
            <span>
              <strong>{snap.litStarsTotal}</strong>
              <small>Запалених зірок</small>
            </span>
          </div>
          <div className="cosmos-stat">
            <span className="cosmos-stat-icon is-green"><IconCheckCircle /></span>
            <span>
              <strong>{snap.completedCount}</strong>
              <small>Завершених сузір’їв</small>
            </span>
          </div>
        </div>
      </div>

      <MapStage>
        {(k) => (
          <>
            <svg className="cosmos-ring" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">
              <circle cx={MAP_CX} cy={MAP_CY} r="415" className="ring-main" />
              <circle cx={MAP_CX} cy={MAP_CY} r="395" className="ring-faint" />
              <circle cx={MAP_CX} cy={MAP_CY} r="205" className="ring-faint" />
              <g className="ring-spokes" style={{ transformOrigin: `${MAP_CX}px ${MAP_CY}px` }}>
                {Array.from({ length: 12 }, (_, i) => {
                  const a = (i * Math.PI) / 6;
                  return <line key={i} x1={MAP_CX + 205 * Math.cos(a)} y1={MAP_CY + 205 * Math.sin(a)} x2={MAP_CX + 415 * Math.cos(a)} y2={MAP_CY + 415 * Math.sin(a)} />;
                })}
              </g>
            </svg>

            {CATEGORIES.map((cat) => {
              const list = CONSTELLATIONS.filter((c) => c.categoryId === cat.id);
              const current = list.find((c) => progressOf.get(c.id)?.status !== 'completed') ?? list[list.length - 1];
              const p = progressOf.get(current.id);
              const done = p?.status === 'completed';
              const m = MAP_POS[cat.id];
              const A = MAP_ART * k;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="cosmos-node"
                  style={{ left: m.x * k, top: m.y * k, width: A, height: A + (100 + LABEL_SHIFT) * k, ['--label' as string]: cat.label }}
                  onClick={() => onOpen(current.id)}
                  aria-label={`Сузір'я ${cat.name}`}
                >
                  <span className="cosmos-node-art" style={{ width: A, height: A }}>
                    <ConstellationArt c={current} cat={cat} litStars={p?.litStars ?? 0} />
                  </span>
                  <span className="cosmos-node-name" style={{ top: (m.ny - m.y + LABEL_SHIFT) * k, fontSize: 15 * k }}>{cat.name}</span>
                  <span className={`cosmos-node-meta${done ? ' is-done' : ''}`} style={{ top: (m.my - m.y + LABEL_SHIFT) * k, fontSize: 12 * k }}>
                    {done ? `Завершено · ${STARS_PER_CONSTELLATION}/${STARS_PER_CONSTELLATION}` : `${p?.litStars ?? 0} / ${STARS_PER_CONSTELLATION} зірок`}
                  </span>
                </button>
              );
            })}
          </>
        )}
      </MapStage>
    </>
  );
}



function Detail({
  c,
  progress,
  forceLocked,
  onBack,
}: {
  c: Constellation;
  progress?: ConstellationProgress;
  forceLocked: boolean;
  onBack: () => void;
}) {
  const cat = getCategory(c.categoryId);
  const status: ConstellationStatus = forceLocked ? 'locked' : progress?.status ?? 'active';
  const xp = forceLocked ? 0 : progress?.progress ?? 0;
  const lit = forceLocked ? 0 : progress?.litStars ?? 0;
  const percent = Math.round((xp / MAX_XP) * 100);
  const toNext = POINTS_PER_STAR - (xp % POINTS_PER_STAR);

  const nextText = status === 'completed' ? '—' : status === 'locked' ? 'після відкриття' : `ще ${toNext} балів`;

  const info =
    status === 'completed'
      ? { icon: <IconCheckCircle size={18} />, title: 'Сузір’я завершено!', text: 'Усі 30 зірок запалені. Твої досягнення стали частиною персонального космосу.' }
      : status === 'locked'
        ? { icon: <IconLock size={18} />, title: 'Як відкрити сузір’я?', text: `Заверши попереднє сузір’я категорії «${cat.name}», щоб відкрити це.` }
        : { icon: <IconBulb />, title: 'Як розвивати сузір’я?', text: `Виконуй завдання, звички та цілі категорії «${cat.name}».` };

  return (
    <div className="cosmos-detail">
      <button type="button" className="cosmos-crumb" onClick={onBack}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        <span className="cosmos-crumb-link">Мій космос</span>
        <span className="cosmos-crumb-sep">/</span>
        <span className="cosmos-crumb-now">{cat.name}</span>
      </button>

      <div className="cosmos-detail-head">
        <h1>Сузір’я {cat.name}</h1>
        <StatusBadge status={status} />
      </div>

      <div className="cosmos-detail-grid">
        <div className="cosmos-canvas">
          <Starfield className="cosmos-bg" density={0.8} />
          <ConstellationArt c={c} cat={cat} litStars={status === 'completed' ? STARS_PER_CONSTELLATION : lit} locked={status === 'locked'} detail />
        </div>

        <div className="cosmos-side">
          <div className={`cosmos-card cosmos-progress is-${status}`}>
            <div className="cosmos-progress-row">
              <h3>Прогрес сузір’я</h3>
              <span className="cosmos-percent">{status === 'completed' ? 100 : percent}%</span>
            </div>
            <div className="cosmos-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="cosmos-fill" style={{ width: `${status === 'completed' ? 100 : percent}%` }} />
            </div>
            <p>{status === 'completed' ? STARS_PER_CONSTELLATION : lit} / {STARS_PER_CONSTELLATION} зірок запалено</p>
          </div>

          <div className="cosmos-pair">
            <div className="cosmos-card cosmos-mini">
              <span className="cosmos-mini-icon is-yellow"><IconBolt /></span>
              <small>Накопичено балів</small>
              <strong>{status === 'completed' ? MAX_XP : xp} XP</strong>
            </div>
            <div className={`cosmos-card cosmos-mini${status === 'completed' ? ' is-done' : ''}`}>
              <span className={`cosmos-mini-icon ${status === 'completed' ? 'is-green' : 'is-violet'}`}>
                {status === 'completed' ? <IconCheckCircle size={18} /> : <IconStar />}
              </span>
              <small>Наступна зірка</small>
              <strong className={status === 'locked' ? 'is-muted' : ''}>{nextText}</strong>
            </div>
          </div>

          <div className={`cosmos-card cosmos-info is-${status}`}>
            <span className="cosmos-info-icon">{info.icon}</span>
            <div>
              <h4>{info.title}</h4>
              <p>{info.text}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



function DevPanel({ previewLocked, setPreviewLocked }: { previewLocked: boolean; setPreviewLocked: (v: boolean) => void }) {
  const [cat, setCat] = useState(CATEGORIES[0].id);
  const [msg, setMsg] = useState('');

  const add = async (type: CosmosEventType, minutes?: number) => {
    const r = await cosmosApi.addEvent({ type, sourceId: `dev-${Date.now()}-${Math.random()}`, categoryId: cat, minutes });
    setMsg(r.ok ? `+${r.points}` : `✕ ${r.reason}`);
  };

  return (
    <div className="cosmos-dev">
      <b>Тест космосу (цілі / фокус)</b>
      <select value={cat} onChange={(e) => setCat(e.target.value)}>
        {CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <button onClick={() => add('goal')}>Ціль +10</button>
      <button onClick={() => add('focus', 25)}>Фокус 25хв +1</button>
      <button onClick={() => add('focus', 10)}>Фокус 10хв</button>
      <button onClick={() => { for (let i = 0; i < 15; i++) void add('goal'); }}>+150 (завершити)</button>
      <label><input type="checkbox" checked={previewLocked} onChange={(e) => setPreviewLocked(e.target.checked)} /> макет «Заблоковано»</label>
      <button onClick={() => void cosmosApi.reset()}>Скинути</button>
      <span>{msg}</span>
    </div>
  );
}