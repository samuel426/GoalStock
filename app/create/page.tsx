'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';

function inHoursISO(h:number){ const d=new Date(); d.setHours(d.getHours()+h); return d.toISOString(); }

export default function Create(){
  const [title,setTitle]=useState('오후 6시까지 운동 30분');
  const [deadline,setDeadline]=useState(inHoursISO(12));
  const router=useRouter();

  const submit=async()=>{
    const user=(await supabase.auth.getUser()).data.user;
    if(!user){ alert('로그인이 필요합니다'); return; }
    const { error } = await supabase.from('goals').insert({ owner:user.id, title, deadline_at:deadline });
    if(error){ alert(error.message); return; }
    router.push('/');
  };

  return (
    <div className="max-w-lg mx-auto rounded-xl border border-neutral-700 bg-neutral-900 p-4">
      <h1 className="text-xl font-semibold mb-3">목표 발행</h1>
      <input
        className="w-full rounded-lg bg-neutral-800 border border-neutral-700 p-2 text-white placeholder-neutral-400"
        value={title}
        onChange={e=>setTitle(e.target.value)}
        placeholder="제목"
      />
      <div className="text-xs text-neutral-300 mt-2">마감(기본 +12시간)</div>
      <input
        className="w-full rounded-lg bg-neutral-800 border border-neutral-700 p-2 text-white"
        type="datetime-local"
        value={new Date(deadline).toISOString().slice(0,16)}
        onChange={e=>setDeadline(new Date(e.target.value).toISOString())}
      />
      <p className="text-[11px] text-neutral-400 mt-2">
        * 정산 시 등록자가 총 풀의 5% 수수료를 가져갑니다. 나머지는 기존 분배 규칙으로 지급돼요.
      </p>
      <div className="flex justify-end mt-3">
        <button className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white" onClick={submit}>발행</button>
      </div>
    </div>
  )
}
