import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import { Avatar, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import { levelFor } from '../lib/gamify';

const PODIUM = {
  1: { h: 'h-28', ring: 'ring-gold', badge: 'bg-gold text-brand-fg', size: 64, crown: true },
  2: { h: 'h-20', ring: 'ring-faint/60', badge: 'bg-faint text-brand-fg', size: 52 },
  3: { h: 'h-14', ring: 'ring-warm/70', badge: 'bg-warm text-brand-fg', size: 52 },
};

function PodiumSpot({ row, place, isMe }) {
  if (!row) return <div className="flex-1" />;
  const p = PODIUM[place];
  return (
    <div className="flex-1 flex flex-col items-center min-w-0 animate-fade-up" style={{ animationDelay: `${(3 - place) * 90}ms` }}>
      <div className="relative">
        {p.crown && <Icon name="star" size={22} fill="currentColor" className="absolute -top-5 left-1/2 -translate-x-1/2 text-gold" />}
        <div className={`rounded-full ring-4 ${p.ring} ring-offset-2 ring-offset-canvas`}><Avatar name={row.name} size={p.size} tone={place === 1 ? 'gold' : 'brand'} /></div>
        <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full grid place-items-center text-xs font-extrabold ${p.badge}`}>{place}</span>
      </div>
      <p className="mt-4 text-sm font-bold text-ink truncate max-w-full px-1">{row.name.split(' ')[0]}{isMe && <span className="text-brand-strong"> (you)</span>}</p>
      <p className="text-xs font-semibold text-muted">{row.points} XP</p>
      <div className={`${p.h} w-full mt-2 rounded-t-2xl bg-gradient-to-b from-brand/25 to-brand/5 border border-b-0 border-line`} />
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get('/analytics/leaderboard').then(({ data }) => setRows(data.leaderboard)).catch(() => setRows([])); }, []);

  if (!rows) return <PageSkeleton />;
  const meIndex = rows.findIndex((r) => user && r._id === user.id);
  const top = rows.slice(0, 3);

  return (
    <div className="page-narrow">
      <PageHeader eyebrow="Leaderboard" title="Top learners" subtitle="Earn XP by answering correctly. Rankings update after every quiz." />

      {rows.length === 0 ? (
        <EmptyState icon="trophy" title="No scores yet" body="Be the first to complete a quiz and claim the top spot." />
      ) : (
        <>
          {meIndex >= 0 && (
            <div className="card p-4 mb-6 flex items-center gap-4 border-brand/40">
              <span className="grid place-items-center w-12 h-12 rounded-2xl bg-brand-soft text-brand-strong font-display text-lg font-extrabold">#{meIndex + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink">Your position</p>
                <p className="text-xs text-muted">{rows[meIndex].points} XP · Level {levelFor(rows[meIndex].points).level}</p>
              </div>
              {meIndex > 0 && <p className="text-xs text-muted text-right">{rows[meIndex - 1].points - rows[meIndex].points + 1} XP to pass<br /><span className="font-semibold text-ink">{rows[meIndex - 1].name.split(' ')[0]}</span></p>}
            </div>
          )}

          {top.length >= 3 && (
            <div className="flex items-end gap-2 sm:gap-4 mb-8 pt-6 px-2">
              <PodiumSpot row={top[1]} place={2} isMe={user && top[1]._id === user.id} />
              <PodiumSpot row={top[0]} place={1} isMe={user && top[0]._id === user.id} />
              <PodiumSpot row={top[2]} place={3} isMe={user && top[2]._id === user.id} />
            </div>
          )}

          <div className="card overflow-hidden">
            {rows.map((r, i) => {
              const isMe = user && r._id === user.id;
              if (top.length >= 3 && i < 3) return null;
              return (
                <div key={r._id} className={`flex items-center gap-3.5 px-4 py-3.5 border-b border-line last:border-b-0 ${isMe ? 'bg-brand-soft/60' : ''}`}>
                  <span className="w-7 text-center text-sm font-bold text-faint">{i + 1}</span>
                  <Avatar name={r.name} size={38} tone={isMe ? 'brand' : 'mute'} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink truncate">{r.name}{isMe && <span className="text-xs text-brand-strong font-medium"> (you)</span>}</p>
                    <p className="text-xs text-faint truncate">{[r.batch, r.badges?.length ? `${r.badges.length} badge${r.badges.length > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="font-display font-bold text-ink">{r.points}<span className="text-xs text-faint font-medium"> XP</span></span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
