'use client';

import { supabase } from '@/lib/supabaseClient';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { useEffect, useState } from 'react';

export default function LoginPage(){
  const [status, setStatus] = useState<string>('');

  useEffect(()=>{
    const sub = supabase.auth.onAuthStateChange(async (_e, session)=>{
      if(session?.user){
        setStatus('세션 확인 중…');
        // 프로필 보장
        const { data, error } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', session.user.id)
          .single();
        if(error) console.warn(error);
        if(!data){
          const { error: insErr } = await supabase.from('profiles').insert({
            id: session.user.id,
            nickname: session.user.email?.split('@')[0] || 'user'
          });
          if(insErr) console.error(insErr);
        }
        setStatus('로그인 완료!');
      } else {
        setStatus('');
      }
    });
    return () => { sub.data.subscription.unsubscribe(); }
  },[]);

  return (
    <div className="max-w-md mx-auto rounded-xl border border-neutral-700 bg-neutral-900 p-4">
      <h1 className="text-xl font-semibold mb-2">로그인 / 회원가입</h1>
      <Auth
        supabaseClient={supabase}
        appearance={{ theme: ThemeSupa, variables: { default: { colors: { inputText: '#ffffff' }}}}}
        providers={[]}
        // 비밀번호 로그인/회원가입 폼이 보이도록
        view="sign_in"
        // (선택) 로그인 후 이동
        redirectTo="http://localhost:3000"
      />
      <p className="text-xs text-neutral-200 mt-2">
        개발 중이라면 Supabase Console에서 <b>Email → Password 로그인</b> 활성화, <b>Site URL/Redirect</b>에 <code>http://localhost:3000</code> 추가하세요.
      </p>
      {status && <p className="text-xs mt-2 text-emerald-300">{status}</p>}
    </div>
  );
}
