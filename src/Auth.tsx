import { useState } from 'react'
import { supabase } from './supabase'

type AuthProps = {
  onClose?: () => void
}

export default function Auth({ onClose }: AuthProps) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              nickname,
            },
          },
        })

        if (error) throw error

        if (data.session) {
          setMessage('회원가입이 완료되었습니다!')
        } else {
          setMessage('가입 확인 이메일을 보냈어요. 이메일을 확인해 주세요!')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        setMessage('로그인되었습니다!')
        onClose?.()
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : '오류가 발생했습니다. 다시 시도해 주세요.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-panel">
      <h2>{isSignUp ? '새로운 작가로 가입하기' : '작가 로그인'}</h2>

      <form onSubmit={handleAuth}>
        {isSignUp && (
          <input
            type="text"
            placeholder="닉네임"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            required
            maxLength={20}
          />
        )}

        <input
          type="email"
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="비밀번호 (8자 이상)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />

        <button type="submit" disabled={loading}>
          {loading
            ? '처리 중...'
            : isSignUp
              ? '회원가입'
              : '로그인'}
        </button>
      </form>

      {message && <p role="status">{message}</p>}

      <button
        type="button"
        onClick={() => {
          setIsSignUp(!isSignUp)
          setMessage('')
        }}
      >
        {isSignUp
          ? '이미 계정이 있나요? 로그인'
          : '아직 계정이 없나요? 회원가입'}
      </button>

      {onClose && (
        <button type="button" onClick={onClose}>
          닫기
        </button>
      )}
    </section>
  )
}
