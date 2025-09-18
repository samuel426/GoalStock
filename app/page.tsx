'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';

type Goal = {
  id: number;
  title: string;
  deadline_at: string; // ISO string
  status: string;
};

type GoalPool = {
  goal_id: number;
  success_pool: number | null;
  fail_pool: number | null;
};

type GoalWithPools = Goal & {
  success_pool: number;
  fail_pool: number;
};

export default function Home() {
  const [goals, setGoals] = useState<GoalWithPools[]>([]);

  useEffect(() => {
    (async () => {
      const gRes = await supabase
        .from('goals')
        .select('id,title,deadline_at,status')
        .order('created_at', { ascending: false })
        .limit(50);

      if (gRes.error) {
        console.error('goals error', gRes.error);
        setGoals([]);
        return;
      }

      const poolsRes = await supabase.from('goal_pools').select('*');
      if (poolsRes.error) {
        console.error('goal_pools error', poolsRes.error);
      }

      const goalsData = (gRes.data ?? []) as Goal[];
      const poolsArr = (poolsRes.data ?? []) as GoalPool[];
      const poolMap = new Map<number, GoalPool>();
      for (const p of poolsArr) poolMap.set(p.goal_id, p);

      const merged: GoalWithPools[] = goalsData.map((g) => {
        const m = poolMap.get(g.id);
        return {
          ...g,
          success_pool: m?.success_pool ?? 0,
          fail_pool: m?.fail_pool ?? 0,
        };
      });

      setGoals(merged);
    })();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-3 text-white">오픈된 목표</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {goals.map((goal) => (
          <div
            key={goal.id}
            className="rounded-xl border border-neutral-700 bg-neutral-900 p-4"
          >
            <div className="flex items-center justify-between">
              <div className="font-sans text-white">{goal.title}</div>
              <span className="text-xs rounded-full border border-neutral-500 px-2 py-0.5 bg-neutral-800 text-white">
                {goal.status}
              </span>
            </div>
            <div className="text-sm text-neutral-100 mt-1">
              마감:{' '}
              {new Date(goal.deadline_at).toLocaleString('ko-KR', {
                timeZone: 'Asia/Seoul',
              })}
            </div>
            <div className="text-sm text-neutral-100 mt-1">
              성공풀{' '}
              <b className="text-white">
                {goal.success_pool.toLocaleString()}
              </b>{' '}
              · 실패풀{' '}
              <b className="text-white">{goal.fail_pool.toLocaleString()}</b>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-[11px] text-neutral-200">
                정산 시 등록자 5% 수수료
              </span>
              <Link
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-sans"
                href={`/goals/${goal.id}`}
              >
                참여/보기
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
