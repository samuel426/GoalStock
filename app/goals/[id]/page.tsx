'use client';

import { supabase } from '@/lib/supabaseClient';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type GoalPool = {
  goal_id: number;
  success_pool: number | null;
  fail_pool: number | null;
};

type GoalRow = {
  id: number;
  owner: string; // uuid
  title: string;
  deadline_at: string; // ISO
  status: string;
};

type OpenRow = {
  id: number;
  title: string;
  deadline_at: string;
  status: string;
  success_pool: number;
  fail_pool: number;
};

function OpenGoalsList({ currentId }: { currentId: number }) {
  const [rows, setRows] = useState<OpenRow[]>([]);

  useEffect(() => {
    (async () => {
      const gRes = await supabase
        .from('goals')
        .select('id,title,deadline_at,status')
        .eq('status', 'OPEN')
        .order('deadline_at', { ascending: true })
        .limit(10);

      const poolsRes = await supabase.from('goal_pools').select('*');

      const g = (gRes.data ?? []) as Array<
        Pick<GoalRow, 'id' | 'title' | 'deadline_at' | 'status'>
      >;
      const pools = (poolsRes.data ?? []) as GoalPool[];
      const map = new Map<number, GoalPool>();
      for (const p of pools) map.set(p.goal_id, p);

      const list: OpenRow[] = g
        .filter((x) => x.id !== currentId)
        .map((x) => ({
          ...x,
          success_pool: map.get(x.id)?.success_pool ?? 0,
          fail_pool: map.get(x.id)?.fail_pool ?? 0,
        }));

      setRows(list);
    })();
  }, [currentId]);

  return (
    <div className="mt-6">
      <div className="font-semibold mb-2 text-white">다른 진행 중 목표</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rows.map((r) => (
          <Link
            key={r.id}
            href={`/goals/${r.id}`}
            className="rounded-xl border border-neutral-700 bg-neutral-900 p-3 hover:bg-neutral-800"
          >
            <div className="flex items-center justify-between">
              <div className="font-medium text-white">{r.title}</div>
              <span className="text-xs px-2 py-0.5 rounded-full border border-neutral-600 bg-neutral-800 text-white">
                {r.status}
              </span>
            </div>
            <div className="text-xs text-neutral-100 mt-1">
              마감:{' '}
              {new Date(r.deadline_at).toLocaleString('ko-KR', {
                timeZone: 'Asia/Seoul',
              })}
            </div>
            <div className="text-xs text-neutral-100 mt-1">
              성공풀 {r.success_pool.toLocaleString()} · 실패풀{' '}
              {r.fail_pool.toLocaleString()}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function GoalDetail() {
  const params = useParams();
  const id = Number(params.id);

  const [goal, setGoal] = useState<GoalRow | null>(null);
  const [pools, setPools] = useState<{ success_pool: number; fail_pool: number }>(
    { success_pool: 0, fail_pool: 0 }
  );
  const [stake, setStake] = useState<number>(10);
  const [side, setSide] = useState<'SUCCESS' | 'FAIL'>('SUCCESS');
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [evidence, setEvidence] = useState<string>('');
  const [result, setResult] = useState<'SUCCESS' | 'FAIL'>('SUCCESS');

  const refresh = useCallback(async () => {
    const gRes = await supabase.from('goals').select('*').eq('id', id).single();
    if (gRes.error) {
      console.error(gRes.error);
      setGoal(null);
      return;
    }
    const g = gRes.data as GoalRow;
    setGoal(g);

    const pRes = await supabase
      .from('goal_pools')
      .select('*')
      .eq('goal_id', id)
      .single();

    if (pRes.error) {
      console.error(pRes.error);
      setPools({ success_pool: 0, fail_pool: 0 });
    } else {
      const p = pRes.data as GoalPool;
      setPools({
        success_pool: p.success_pool ?? 0,
        fail_pool: p.fail_pool ?? 0,
      });
    }

    const u = (await supabase.auth.getUser()).data.user;
    setIsOwner(Boolean(u && u.id === g.owner));
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const predict = async () => {
    const u = (await supabase.auth.getUser()).data.user;
    if (!u) {
      alert('로그인이 필요합니다');
      return;
    }
    const { error } = await supabase
      .from('predictions')
      .insert({ goal_id: id, user_id: u.id, side, stake });
    if (error) {
      alert(error.message);
      return;
    }
    await refresh();
  };

  const resolve = async () => {
    if (!isOwner) return;
    const { error } = await supabase
      .from('resolutions')
      .upsert({ goal_id: id, result, evidence_text: evidence });
    if (error) {
      alert(error.message);
      return;
    }
    alert('확정 요청 등록됨(검증 후 정산).');
  };

  const vote = async (ok: boolean) => {
    const u = (await supabase.auth.getUser()).data.user;
    if (!u) {
      alert('로그인이 필요합니다');
      return;
    }
    const { error } = await supabase
      .from('verification_votes')
      .insert({ goal_id: id, voter_id: u.id, vote: ok ? 'OK' : 'NO' });
    if (error) {
      alert(error.message);
      return;
    }
    alert('투표 완료');
  };

  return (
    <div className="rounded-xl border border-neutral-700 bg-neutral-900 p-4">
      {goal && (
        <>
          <div className="text-xl font-semibold text-white">{goal.title}</div>
          <div className="text-sm text-neutral-100 mt-1">
            마감:{' '}
            {new Date(goal.deadline_at).toLocaleString('ko-KR', {
              timeZone: 'Asia/Seoul',
            })}
          </div>
          <div className="text-sm text-white">상태: {goal.status}</div>

          <p className="text-[11px] text-neutral-200 mt-1">
            정산 시 등록자가 <b>총 풀의 5%</b>를 수수료로 가져가고, 나머지로 기존
            방식(승자 원금 + 패자 풀 비례)으로 분배됩니다.
          </p>

          <hr className="border-neutral-700 my-3" />

          <div className="flex items-center gap-2">
            <button
              className={`px-3 py-1.5 rounded-lg ${
                side === 'SUCCESS'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-black font-semibold'
                  : 'bg-neutral-700 hover:bg-neutral-600 text-white'
              }`}
              onClick={() => setSide('SUCCESS')}
            >
              성공
            </button>
            <button
              className={`px-3 py-1.5 rounded-lg ${
                side === 'FAIL'
                  ? 'bg-red-500 hover:bg-red-400 text-black font-semibold'
                  : 'bg-neutral-700 hover:bg-neutral-600 text-white'
              }`}
              onClick={() => setSide('FAIL')}
            >
              실패
            </button>
            <input
              className="w-40"
              type="range"
              min={5}
              max={50}
              step={5}
              value={stake}
              onChange={(e) => setStake(parseInt(e.target.value))}
            />
            <button
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-semibold"
              onClick={predict}
            >
              예측 참여({stake})
            </button>
          </div>

          <div className="text-sm text-neutral-100 mt-2">
            성공풀 <b className="text-white">{pools.success_pool.toLocaleString()}</b>{' '}
            · 실패풀 <b className="text-white">{pools.fail_pool.toLocaleString()}</b>
          </div>

          <hr className="border-neutral-700 my-3" />

          <div className="flex gap-2">
            <button
              className="px-3 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white"
              onClick={() => vote(true)}
            >
              검증 OK
            </button>
            <button
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white"
              onClick={() => vote(false)}
            >
              검증 NO
            </button>
          </div>

          {isOwner && (
            <div className="mt-4">
              <div className="font-semibold mb-2 text-white">증거 & 결과</div>
              <textarea
                className="w-full rounded-lg bg-neutral-800 border border-neutral-700 p-2 text-white placeholder-neutral-400"
                placeholder="증거 설명(이미지는 스토리지 업로드 후 링크 붙여넣기)"
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
              />
              <div className="flex gap-2 mt-2">
                <button
                  className={`px-3 py-1.5 rounded-lg ${
                    result === 'SUCCESS'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-black font-semibold'
                      : 'bg-neutral-700 hover:bg-neutral-600 text-white'
                  }`}
                  onClick={() => setResult('SUCCESS')}
                >
                  성공
                </button>
                <button
                  className={`px-3 py-1.5 rounded-lg ${
                    result === 'FAIL'
                      ? 'bg-red-500 hover:bg-red-400 text-black font-semibold'
                      : 'bg-neutral-700 hover:bg-neutral-600 text-white'
                  }`}
                  onClick={() => setResult('FAIL')}
                >
                  실패
                </button>
                <button
                  className="px-3 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white"
                  onClick={resolve}
                >
                  확정 요청
                </button>
              </div>
              <p className="text-[11px] text-neutral-200 mt-1">
                * 참여자 검증 2표↑ 또는 마감+2h 경과 시 5분 내 자동 정산
              </p>
            </div>
          )}

          <OpenGoalsList currentId={id} />
        </>
      )}
    </div>
  );
}
