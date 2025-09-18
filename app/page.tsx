'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';

type Goal = { id:number; title:string; deadline_at:string; status:string; };
type Pools = { goal_id:number; success_pool:number|null; fail_pool:number|null; };

export default function Home(){
  const [goals, setGoals] = useState<(Goal & {success_pool:number, fail_pool:number})[]>([]);

  useEffect(()=>{ (async()=>{
    const gRes = await supabase
      .from('goals')
      .select('id,title,deadline_at,status')
      .order('created_at',{ascending:false})
      .limit(50);
    if (gRes.error) console.error('goals error', gRes.error);

    const poolsRes = await supabase.from('goal_pools').select('*');
    if (poolsRes.error) console.error('goal_pools error', poolsRes.error);

    const map = new Map<number, Pools>();
    (poolsRes.data||[]).forEach((p:any)=> map.set(p.goal_id, p as any));

    setGoals((gRes.data||[]).map(x => ({
      ...x,
      success_pool: map.get(x.id)?.success_pool ?? 0,
      fail_pool: map.get(x.id)?.fail_pool ?? 0
    })));
  })() },[]);

  return (
    <div>
      <h1 className="text-2xl font-sans mb-3 text-white">오픈된 목표</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {goals.map(goal=>(
          <div key={goal.id} className="rounded-xl border border-neutral-700 bg-neutral-900 p-4">
            <div className="flex items-center justify-between">
              {/* 제목 흰색 */}
              <div className="font-sans text-white">{goal.title}</div>
              {/* 상태 배지 텍스트도 흰색 */}
              <span className="text-xs rounded-full border border-neutral-500 px-2 py-0.5 bg-neutral-800 text-white">
                {goal.status}
              </span>
            </div>
            <div className="text-sm text-neutral-100 mt-1">
              마감: {new Date(goal.deadline_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}
            </div>
            <div className="text-sm text-neutral-100 mt-1">
              성공풀 <b className="text-white">{goal.success_pool.toLocaleString()}</b> · 실패풀 <b className="text-white">{goal.fail_pool.toLocaleString()}</b>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-[11px] text-neutral-200">정산 시 등록자 5% 수수료</span>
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
