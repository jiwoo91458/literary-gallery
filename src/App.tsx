import Auth from './Auth'
import { useEffect, useState } from 'react'
import {
  BookOpen,
  Search,
  PenLine,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react'
import { supabase } from './supabase'

type Post = {
  id: number
  dbId?: string
  title: string
  author: string
  genre: string
  type: string
  date: string
  body: string
  background: string
}

const initialPosts: Post[] = []

const backgrounds = [
  '#ffffff',
  '#f5eee5',
  '#f0eee7',
  '#e9eee9',
  '#eeeaf0',
  '#f3e9e5',
  '#e9edf1',
  '#f3f0df',
]

function App() {
  const [showAuth, setShowAuth] = useState(false)
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)

useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setUser(session?.user ?? null)
  })

  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setUser(session?.user ?? null)
    }
  )

  return () => subscription.unsubscribe()
}, [])
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('latest')
  const [selectedGenre, setSelectedGenre] = useState('전체')
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [writing, setWriting] = useState(false)
  const [showBookshelf, setShowBookshelf] = useState(false)
  const [bookshelfPosts, setBookshelfPosts] = useState<Post[]>([])
const [bookshelfTab, setBookshelfTab] = useState('내 작품')
  useEffect(() => {
  const loadBookshelf = async () => {
    if (!user) {
      setBookshelfPosts([])
      return
    }

    const { data, error } = await supabase
      .from('posts')
      .select('id, title, body, background_color, genres, work_types, created_at')
      .eq('author_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('내 작품 불러오기 실패:', error)
      return
    }

    setBookshelfPosts((data ?? []).map((post, index) => ({
      id: new Date(post.created_at).getTime() + index,
      dbId: post.id,
      title: post.title,
      author: user.email || '나',
      genre: post.genres?.[0] || '기타',
      type: post.work_types?.[0] || '창작',
      date: new Date(post.created_at).toLocaleDateString('ko-KR'),
      body: post.body,
      background: post.background_color || backgrounds[0],
    })))
  }

  loadBookshelf()
}, [user, showBookshelf])
  const [mobileMenu, setMobileMenu] = useState(false)

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [genre, setGenre] = useState('시')
  const [workType, setWorkType] = useState('창작')
  const [background, setBackground] = useState(backgrounds[0])
  useEffect(() => {
  const loadPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('id, author_id, title, body, background_color, genres, work_types, created_at')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('작품 불러오기 실패:', error)
      return
    }

    const authorIds = [...new Set((data ?? []).map((post) => post.author_id))]
    let profilesById: Record<string, string> = {}

    if (authorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, nickname')
        .in('id', authorIds)

      profiles?.forEach((profile) => {
        profilesById[profile.id] = profile.nickname
      })
    }

    setPosts((data ?? []).map((post, index) => ({
      id: new Date(post.created_at).getTime() + index,
      dbId: post.id,
      title: post.title,
      author: profilesById[post.author_id] || '작가',
      genre: post.genres?.[0] || '기타',
      type: post.work_types?.[0] || '창작',
      date: new Date(post.created_at).toLocaleDateString('ko-KR'),
      body: post.body,
      background: post.background_color || backgrounds[0],
    })))
  }

  loadPosts()
}, [])

  const genres = ['전체', '시', '소설', '수필', '기타']

  const filteredPosts = posts
    .filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(search.toLowerCase()) ||
        post.author.toLowerCase().includes(search.toLowerCase())

      const matchesGenre =
        selectedGenre === '전체' || post.genre === selectedGenre

      return matchesSearch && matchesGenre
    })
    .sort((a, b) =>
      sort === 'latest' ? b.id - a.id : a.id - b.id,
    )

  async function addPost() {
  if (!title.trim() || !body.trim()) {
    alert('제목과 본문을 모두 입력해 주세요.')
    return
  }

  if (!user) {
    alert('작품을 등록하려면 먼저 로그인해 주세요.')
    return
  }

  if (workType === '기존 작품') {
    alert('기존 작품의 출처 입력 기능은 다음 단계에서 연결할게요.')
    return
  }

  const { data, error } = await supabase
    .from('posts')
    .insert({
      author_id: user.id,
      title: title.trim(),
      body: body.trim(),
      visibility: 'public',
      background_color: background,
      genres: [genre],
      work_types: [workType],
      source_type: workType === 'AI' ? 'ai' : 'original',
    })
    .select('id, created_at')
    .single()

  if (error) {
    console.error('작품 저장 실패:', error)
    alert('작품 저장에 실패했어요: ' + error.message)
    return
  }

    const { data: profile } = await supabase
  .from('profiles')
  .select('nickname')
  .eq('id', user.id)
  .maybeSingle()
  const newPost: Post = {
    id: new Date(data.created_at).getTime(),
    dbId: data.id,
    title: title.trim(),
    author: profile?.nickname || '작가',
    genre,
    type: workType,
    date: new Date(data.created_at).toLocaleDateString('ko-KR'),
    body: body.trim(),
    background,
  }

  setPosts((current) => [newPost, ...current])
  setTitle('')
  setBody('')
  setWriting(false)

  alert('작품이 성공적으로 등록되었습니다!')
}

  return (
    <div className="site">
            {showAuth && (
        <div className="auth-overlay">
          <Auth onClose={() => setShowAuth(false)} />
        </div>
      )}
      <header className="header">
        <a className="logo" href="#" onClick={() => {
          setSelectedPost(null)
          setWriting(false)
        }}>
          <BookOpen size={23} strokeWidth={1.5} />
          <span>문학 전시관</span>
        </a>

        <nav className={mobileMenu ? 'nav open' : 'nav'}>
          <button onClick={() => {
  setShowBookshelf(false)
  setSelectedPost(null)
  setWriting(false)
  setMobileMenu(false)
}}>전시관</button>
          <button onClick={() => {
  setShowBookshelf(true)
  setSelectedPost(null)
  setWriting(false)
  setMobileMenu(false)
}}>
  내 책장
</button>
          <button onClick={async () => {
  if (user) {
    await supabase.auth.signOut()
  } else {
    setShowAuth(true)
  }
  setMobileMenu(false)
}}>
  {user ? '로그아웃' : '로그인'}
</button>
        </nav>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="메뉴 열기"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">A SMALL LITERARY GALLERY</p>
          <h1>
            문장으로 남긴 마음,
            <br />
            <em>이곳에 전시합니다.</em>
          </h1>
          <p className="hero-description">
            누군가의 문장을 읽고, 나의 이야기를 나누는 작은 공간.
            <br />
            천천히 머물다 가세요.
          </p>
          <button className="write-button" onClick={() => {
            setSelectedPost(null)
            setWriting(true)
          }}>
            <PenLine size={16} />
            나의 작품 전시하기
          </button>
        </section>

        <section className="gallery">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE COLLECTION</p>
              <h2>작품 둘러보기</h2>
            </div>
            <span className="post-count">{posts.length}개의 작품</span>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="작품 제목 또는 작가 검색"
              />
            </div>

            <label className="sort-select">
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="latest">최신순</option>
                <option value="oldest">오래된 순</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </div>

          <div className="genre-list">
            {genres.map((item) => (
              <button
                key={item}
                className={selectedGenre === item ? 'genre active' : 'genre'}
                onClick={() => setSelectedGenre(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {showBookshelf ? (
  <section className="gallery">
    <div className="section-heading">
      <div>
        <p className="eyebrow">MY BOOKSHELF</p>
        <h2>내 책장</h2>
      </div>
      <span className="post-count">{bookshelfPosts.length}개의 작품</span>
    </div>

    <div className="post-grid">
      {bookshelfPosts.length > 0 ? (
        bookshelfPosts.map((post) => (
          <button
            className="post-card"
            key={post.dbId}
            style={{ background: post.background }}
            onClick={() => setSelectedPost(post)}
          >
            <span className="card-category">{post.genre}</span>
            <h3>{post.title}</h3>
            <p className="card-excerpt">
              {post.body.slice(0, 85)}
              {post.body.length > 85 ? '…' : ''}
            </p>
            <div className="card-footer">
              <span>{post.author}</span>
              <span>{post.date}</span>
            </div>
          </button>
        ))
      ) : (
        <div className="empty-state">
          <BookOpen size={30} strokeWidth={1.2} />
          <h3>아직 내 작품이 없습니다.</h3>
          <p>첫 작품을 전시해 보세요.</p>
        </div>
      )}
    </div>
  </section>
) : selectedPost ? (
            <article className="detail" style={{ background: selectedPost.background }}>
              <button className="back-button" onClick={() => setSelectedPost(null)}>
                ← 목록으로
              </button>
              <p className="detail-meta">
                {selectedPost.genre} · {selectedPost.type} · {selectedPost.date}
              </p>
              <h2>{selectedPost.title}</h2>
              <p className="detail-author">by {selectedPost.author}</p>
              <div className="detail-body">{selectedPost.body}</div>
            </article>
          ) : writing ? (
            <section className="composer">
              <div className="composer-heading">
                <h3>새로운 작품</h3>
                <button className="icon-button" onClick={() => setWriting(false)}>
                  <X size={19} />
                </button>
              </div>

              <input
                className="title-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="작품의 제목을 입력하세요"
                maxLength={100}
              />

              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="당신의 문장을 이곳에 남겨 주세요."
                rows={12}
              />

              <div className="form-row">
                <label>
                  작품 종류
                  <select value={genre} onChange={(event) => setGenre(event.target.value)}>
                    <option>시</option>
                    <option>소설</option>
                    <option>수필</option>
                    <option>기타</option>
                  </select>
                </label>
                <label>
                  출처
                  <select value={workType} onChange={(event) => setWorkType(event.target.value)}>
                    <option>창작</option>
                    <option>AI</option>
                    <option>기존 작품</option>
                  </select>
                </label>
              </div>

              <p className="color-label">작품 배경색</p>
              <div className="color-list">
                {backgrounds.map((color) => (
                  <button
                    key={color}
                    className={background === color ? 'color-dot chosen' : 'color-dot'}
                    style={{ background: color }}
                    onClick={() => setBackground(color)}
                    aria-label={`배경색 ${color}`}
                  />
                ))}
              </div>

              <div className="composer-actions">
                <button className="cancel-button" onClick={() => setWriting(false)}>
                  취소
                </button>
                <button className="write-button" onClick={addPost}>
                  작품 등록
                </button>
              </div>
              <p className="notice">
                현재 작성한 작품은 이 화면 안에서만 임시로 표시됩니다.
                실제 저장 기능은 Supabase 연결 후 작동합니다.
              </p>
            </section>
          ) : filteredPosts.length > 0 ? (
            <div className="post-grid">
              {filteredPosts.map((post) => (
                <button
                  className="post-card"
                  key={post.id}
                  style={{ background: post.background }}
                  onClick={() => setSelectedPost(post)}
                >
                  <span className="card-category">{post.genre}</span>
                  <h3>{post.title}</h3>
                  <p className="card-excerpt">
                    {post.body.slice(0, 85)}
                    {post.body.length > 85 ? '…' : ''}
                  </p>
                  <div className="card-footer">
                    <span>{post.author}</span>
                    <span>{post.date}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <BookOpen size={30} strokeWidth={1.2} />
              <h3>아직 전시된 작품이 없습니다.</h3>
              <p>
                이곳에 처음으로 당신의 문장을 전시해 보세요.
              </p>
              <button className="text-button" onClick={() => setWriting(true)}>
                첫 작품 작성하기 →
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <BookOpen size={17} strokeWidth={1.4} />
        <p>문학 전시관 · 문장과 마음이 머무는 곳</p>
        <span>© Literary Gallery</span>
      </footer>
    </div>
  )
}

export default App
